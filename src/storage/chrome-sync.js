import { validateBackupPayload } from '../backup-schema.js';
import { debounce } from '../utils.js';
import { stripBinaryBackgrounds } from './sync-crypto.js';

export const CHROME_SYNC_CHUNK_SIZE = 7000;
export const CHROME_SYNC_MAX_BYTES = 95000;

const CHROME_SYNC_CFG_KEY = 'focushub_chrome_sync_enabled_v1';
const META_KEY = 'fh_sync_meta';
const CHUNK_PREFIX = 'fh_sync_';

let isApplyingRemote = false;

export function isChromeSyncAvailable() {
  return typeof chrome !== 'undefined' && Boolean(chrome?.storage?.sync);
}

export function isChromeSyncEnabled() {
  try {
    return localStorage.getItem(CHROME_SYNC_CFG_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setChromeSyncEnabled(enabled) {
  try {
    localStorage.setItem(CHROME_SYNC_CFG_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore
  }
}

export function packChromeSyncChunks(payloadObj) {
  const cleaned = stripBinaryBackgrounds(payloadObj);
  const serialized = JSON.stringify(cleaned);
  const byteLength = new TextEncoder().encode(serialized).length;
  if (byteLength > CHROME_SYNC_MAX_BYTES) {
    return {
      ok: false,
      error: `State (${byteLength} bytes) exceeds Chrome Sync limit (${CHROME_SYNC_MAX_BYTES} bytes).`,
    };
  }

  const chunks = {};
  const count = Math.max(1, Math.ceil(serialized.length / CHROME_SYNC_CHUNK_SIZE));
  for (let i = 0; i < count; i += 1) {
    chunks[`${CHUNK_PREFIX}${i}`] = serialized.slice(
      i * CHROME_SYNC_CHUNK_SIZE,
      (i + 1) * CHROME_SYNC_CHUNK_SIZE
    );
  }
  chunks[META_KEY] = {
    v: 1,
    count,
    updatedAt: Number(cleaned?.updatedAt) || Date.now(),
  };

  return { ok: true, chunks, count };
}

export function unpackChromeSyncChunks(storageMap) {
  if (!storageMap || typeof storageMap !== 'object') return null;
  const meta = storageMap[META_KEY];
  if (!meta || meta.v !== 1 || !Number.isInteger(meta.count) || meta.count <= 0) {
    return null;
  }

  let joined = '';
  for (let i = 0; i < meta.count; i += 1) {
    const part = storageMap[`${CHUNK_PREFIX}${i}`];
    if (typeof part !== 'string') return null;
    joined += part;
  }

  try {
    const parsed = JSON.parse(joined);
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      updatedAt: Number(meta.updatedAt) || 0,
      state: parsed,
    };
  } catch {
    return null;
  }
}

export async function pushToChromeSync(stateObj) {
  if (!isChromeSyncAvailable()) {
    return { ok: false, error: 'Chrome Sync unavailable' };
  }
  const packed = packChromeSyncChunks(stateObj);
  if (!packed.ok) return packed;

  const existing = await chrome.storage.sync.get(null);
  const staleKeys = Object.keys(existing || {}).filter((k) => {
    if (!k.startsWith(CHUNK_PREFIX) || k === META_KEY) return false;
    const idx = Number(k.slice(CHUNK_PREFIX.length));
    return Number.isInteger(idx) && idx >= packed.count;
  });

  await chrome.storage.sync.set(packed.chunks);
  if (staleKeys.length > 0) {
    await chrome.storage.sync.remove(staleKeys);
  }
  return { ok: true, updatedAt: packed.chunks[META_KEY].updatedAt };
}

export async function pullFromChromeSync() {
  if (!isChromeSyncAvailable()) {
    return { ok: false, error: 'Chrome Sync unavailable' };
  }
  const all = await chrome.storage.sync.get(null);
  const unpacked = unpackChromeSyncChunks(all);
  if (!unpacked) {
    return { ok: false, error: 'No Chrome Sync data found.' };
  }
  const validated = validateBackupPayload(unpacked.state);
  if (!validated.ok) return validated;
  return { ok: true, updatedAt: unpacked.updatedAt, state: validated.value };
}

const debouncedPush = debounce((stateObj) => {
  if (isApplyingRemote || !isChromeSyncAvailable() || !isChromeSyncEnabled()) return;
  pushToChromeSync(stateObj).catch((err) => {
    console.warn('Chrome Sync push failed:', err);
  });
}, 2000);

export function scheduleChromeSyncPush(stateObj) {
  if (isApplyingRemote || !isChromeSyncAvailable() || !isChromeSyncEnabled()) return;
  debouncedPush(stateObj);
}

export async function initChromeSync(getLocalUpdatedAt, onRemoteStateApplied) {
  if (!isChromeSyncAvailable()) return;

  if (isChromeSyncEnabled()) {
    try {
      const res = await pullFromChromeSync();
      if (res.ok && res.updatedAt > (getLocalUpdatedAt() || 0)) {
        isApplyingRemote = true;
        try {
          onRemoteStateApplied(res.state);
        } finally {
          isApplyingRemote = false;
        }
      }
    } catch (err) {
      console.warn('Initial Chrome Sync pull failed:', err);
    }
  }

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'sync' || !isChromeSyncEnabled() || !changes[META_KEY]) return;
    const newMeta = changes[META_KEY].newValue;
    if (!newMeta || (Number(newMeta.updatedAt) || 0) <= (getLocalUpdatedAt() || 0)) return;

    pullFromChromeSync()
      .then((res) => {
        if (res.ok && res.updatedAt > (getLocalUpdatedAt() || 0)) {
          isApplyingRemote = true;
          try {
            onRemoteStateApplied(res.state);
          } finally {
            isApplyingRemote = false;
          }
        }
      })
      .catch((err) => console.warn('Chrome Sync onChanged pull failed:', err));
  });
}
