import { validateBackupPayload } from '../backup-schema.js';
import { debounce, isSafeLinkUrl, showToast } from '../utils.js';
import {
  decryptSyncPayload,
  deriveAuthToken,
  encryptSyncPayload,
  stripBinaryBackgrounds,
} from './sync-crypto.js';

const CLOUD_SYNC_CFG_KEY = 'focushub_cloud_sync_cfg_v1';
const CLOUD_SYNC_PASS_KEY = 'focushub_cloud_sync_pass_v1';
const VAULT_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;

let isApplyingRemote = false;

export function generateVaultId() {
  const bytes = new Uint8Array(18);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 24);
}

export function loadCloudSyncConfig() {
  try {
    const raw = localStorage.getItem(CLOUD_SYNC_CFG_KEY);
    if (!raw) {
      return {
        enabled: false,
        workerUrl: '',
        vaultId: '',
        rememberPassphrase: false,
        lastSyncedAt: 0,
      };
    }
    const parsed = JSON.parse(raw);
    return {
      enabled: Boolean(parsed?.enabled),
      workerUrl: typeof parsed?.workerUrl === 'string' ? parsed.workerUrl.trim() : '',
      vaultId: typeof parsed?.vaultId === 'string' ? parsed.vaultId.trim() : '',
      rememberPassphrase: Boolean(parsed?.rememberPassphrase),
      lastSyncedAt: Number(parsed?.lastSyncedAt) || 0,
    };
  } catch {
    return {
      enabled: false,
      workerUrl: '',
      vaultId: '',
      rememberPassphrase: false,
      lastSyncedAt: 0,
    };
  }
}

export function saveCloudSyncConfig(cfg) {
  try {
    localStorage.setItem(CLOUD_SYNC_CFG_KEY, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

export function loadCloudPassphrase(rememberPassphrase) {
  try {
    if (rememberPassphrase) {
      return (
        localStorage.getItem(CLOUD_SYNC_PASS_KEY) ||
        sessionStorage.getItem(CLOUD_SYNC_PASS_KEY) ||
        ''
      );
    }
    return sessionStorage.getItem(CLOUD_SYNC_PASS_KEY) || '';
  } catch {
    return '';
  }
}

export function saveCloudPassphrase(passphrase, rememberPassphrase) {
  try {
    if (passphrase) {
      sessionStorage.setItem(CLOUD_SYNC_PASS_KEY, passphrase);
    } else {
      sessionStorage.removeItem(CLOUD_SYNC_PASS_KEY);
    }
    if (rememberPassphrase && passphrase) {
      localStorage.setItem(CLOUD_SYNC_PASS_KEY, passphrase);
    } else {
      localStorage.removeItem(CLOUD_SYNC_PASS_KEY);
    }
  } catch {
    // ignore
  }
}

function buildSyncEndpoint(workerUrl, vaultId) {
  const base = String(workerUrl || '')
    .trim()
    .replace(/\/+$/, '');
  if (!isSafeLinkUrl(base)) {
    throw new Error('Invalid Cloud Sync Worker URL.');
  }
  if (!VAULT_ID_RE.test(String(vaultId || '').trim())) {
    throw new Error('Vault ID must be 8–64 alphanumeric, _ or - characters.');
  }
  return `${base}/sync/${encodeURIComponent(vaultId.trim())}`;
}

export async function pushCloudSync(stateObj, cfgOverride = null) {
  const cfg = cfgOverride || loadCloudSyncConfig();
  const passphrase =
    cfgOverride?.passphrase ?? loadCloudPassphrase(Boolean(cfg.rememberPassphrase));
  if (!passphrase) {
    return { ok: false, error: 'Encryption passphrase is required.' };
  }

  let endpoint;
  try {
    endpoint = buildSyncEndpoint(cfg.workerUrl, cfg.vaultId);
  } catch (err) {
    return { ok: false, error: err.message };
  }

  const cleaned = stripBinaryBackgrounds(stateObj);
  const updatedAt = Number(cleaned.updatedAt) || Date.now();
  cleaned.updatedAt = updatedAt;

  const token = await deriveAuthToken(cfg.vaultId.trim(), passphrase);
  const envelope = await encryptSyncPayload(cleaned, passphrase);

  const res = await fetch(endpoint, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ updatedAt, envelope }),
  });

  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    return { ok: false, error: errJson.error || `Cloud Sync error (${res.status})` };
  }

  const savedCfg = loadCloudSyncConfig();
  savedCfg.lastSyncedAt = Date.now();
  saveCloudSyncConfig(savedCfg);
  return { ok: true, updatedAt };
}

export async function pullCloudSync(cfgOverride = null) {
  const cfg = cfgOverride || loadCloudSyncConfig();
  const passphrase =
    cfgOverride?.passphrase ?? loadCloudPassphrase(Boolean(cfg.rememberPassphrase));
  if (!passphrase) {
    return { ok: false, error: 'Encryption passphrase is required.' };
  }

  let endpoint;
  try {
    endpoint = buildSyncEndpoint(cfg.workerUrl, cfg.vaultId);
  } catch (err) {
    return { ok: false, error: err.message };
  }

  const token = await deriveAuthToken(cfg.vaultId.trim(), passphrase);
  const res = await fetch(endpoint, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    return { ok: false, error: errJson.error || `Cloud Sync error (${res.status})` };
  }

  const body = await res.json();
  const decrypted = await decryptSyncPayload(body.envelope, passphrase);
  const validated = validateBackupPayload(decrypted);
  if (!validated.ok) return validated;

  const savedCfg = loadCloudSyncConfig();
  savedCfg.lastSyncedAt = Date.now();
  saveCloudSyncConfig(savedCfg);

  return { ok: true, updatedAt: Number(body.updatedAt) || 0, state: validated.value };
}

const debouncedCloudPush = debounce((stateObj) => {
  if (isApplyingRemote) return;
  const cfg = loadCloudSyncConfig();
  const passphrase = loadCloudPassphrase(cfg.rememberPassphrase);
  if (!cfg.enabled || !cfg.workerUrl || !cfg.vaultId || !passphrase) return;

  pushCloudSync(stateObj, { ...cfg, passphrase }).catch((err) => {
    console.warn('Cloud Sync push failed:', err);
  });
}, 2500);

export function scheduleCloudSyncPush(stateObj) {
  if (isApplyingRemote) return;
  const cfg = loadCloudSyncConfig();
  const passphrase = loadCloudPassphrase(cfg.rememberPassphrase);
  if (!cfg.enabled || !cfg.workerUrl || !cfg.vaultId || !passphrase) return;
  debouncedCloudPush(stateObj);
}

export function initCloudSyncControls(getState, applyRemoteState) {
  const urlInput = document.getElementById('cloud-sync-url-input');
  const vaultInput = document.getElementById('cloud-sync-vault-input');
  const genBtn = document.getElementById('cloud-sync-gen-btn');
  const passInput = document.getElementById('cloud-sync-pass-input');
  const rememberToggle = document.getElementById('cloud-sync-remember-toggle');
  const enableToggle = document.getElementById('cloud-sync-enable-toggle');
  const pushBtn = document.getElementById('cloud-sync-push-btn');
  const pullBtn = document.getElementById('cloud-sync-pull-btn');
  const statusBadge = document.getElementById('cloud-sync-status-badge');

  if (!urlInput || !vaultInput || !passInput) return;

  function updateBadge(text, active = false) {
    if (!statusBadge) return;
    statusBadge.textContent = text;
    statusBadge.className = active
      ? 'text-[10px] font-mono px-1.5 py-0.5 rounded-sm bg-emerald-500/20 text-emerald-300'
      : 'text-[10px] font-mono px-1.5 py-0.5 rounded-sm bg-white/10 text-white/60';
  }

  function hydrateUI() {
    const cfg = loadCloudSyncConfig();
    const pass = loadCloudPassphrase(cfg.rememberPassphrase);
    urlInput.value = cfg.workerUrl;
    vaultInput.value = cfg.vaultId;
    passInput.value = pass;
    if (rememberToggle) rememberToggle.checked = cfg.rememberPassphrase;
    if (enableToggle) enableToggle.checked = cfg.enabled;
    updateBadge(cfg.enabled ? 'On' : 'Off', cfg.enabled);
  }

  function persistFromInputs() {
    const prev = loadCloudSyncConfig();
    const next = {
      ...prev,
      workerUrl: urlInput.value.trim(),
      vaultId: vaultInput.value.trim(),
      rememberPassphrase: Boolean(rememberToggle?.checked),
      enabled: Boolean(enableToggle?.checked),
    };
    saveCloudSyncConfig(next);
    saveCloudPassphrase(passInput.value, next.rememberPassphrase);
    updateBadge(next.enabled ? 'On' : 'Off', next.enabled);
    return { ...next, passphrase: passInput.value };
  }

  hydrateUI();

  urlInput.addEventListener('change', persistFromInputs);
  vaultInput.addEventListener('change', persistFromInputs);
  passInput.addEventListener('change', persistFromInputs);
  rememberToggle?.addEventListener('change', persistFromInputs);
  enableToggle?.addEventListener('change', persistFromInputs);

  genBtn?.addEventListener('click', () => {
    vaultInput.value = generateVaultId();
    persistFromInputs();
  });

  pushBtn?.addEventListener('click', async () => {
    const cfg = persistFromInputs();
    updateBadge('...', true);
    try {
      const res = await pushCloudSync(getState(), cfg);
      if (res.ok) {
        updateBadge('Synced', true);
        showToast('✓ Cloud Sync: snapshot encrypted & uploaded!');
      } else {
        updateBadge('Err', false);
        showToast(`⚠️ ${res.error}`);
      }
    } catch (err) {
      updateBadge('Err', false);
      showToast(`⚠️ ${err?.message || 'Cloud Sync failed'}`);
    }
  });

  pullBtn?.addEventListener('click', async () => {
    const cfg = persistFromInputs();
    updateBadge('...', true);
    try {
      const res = await pullCloudSync(cfg);
      if (res.ok) {
        isApplyingRemote = true;
        try {
          applyRemoteState(res.state);
        } finally {
          isApplyingRemote = false;
        }
        updateBadge('Synced', true);
        showToast('✓ Cloud Sync: snapshot decrypted & restored!');
      } else {
        updateBadge('Err', false);
        showToast(`⚠️ ${res.error}`);
      }
    } catch (err) {
      updateBadge('Err', false);
      showToast(`⚠️ ${err?.message || 'Decrypt/pull failed'}`);
    }
  });

  // Auto-pull on startup if enabled and configured
  const cfg = loadCloudSyncConfig();
  const pass = loadCloudPassphrase(cfg.rememberPassphrase);
  if (cfg.enabled && cfg.workerUrl && cfg.vaultId && pass) {
    pullCloudSync({ ...cfg, passphrase: pass })
      .then((res) => {
        const localUpdatedAt = Number(getState()?.updatedAt) || 0;
        if (res.ok && res.updatedAt > localUpdatedAt) {
          isApplyingRemote = true;
          try {
            applyRemoteState(res.state);
          } finally {
            isApplyingRemote = false;
          }
          updateBadge('Synced', true);
        }
      })
      .catch(() => {
        // Offline or unreachable — keep local state silently
      });
  }
}
