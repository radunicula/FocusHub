import { IDB_MARKER } from './constants.js';
import { cachedIdbBgDataUrl, saveCustomBgToIDB } from './storage/idb.js';
import {
  clearSyncFileHandleFromIDB,
  loadSyncFileHandleFromIDB,
  saveSyncFileHandleToIDB,
  setAutoSyncFileHandle,
  updateAutoSyncUI,
  writeAutoSyncFile,
} from './storage/autosync.js';
import {
  initChromeSync,
  isChromeSyncAvailable,
  isChromeSyncEnabled,
  pullFromChromeSync,
  pushToChromeSync,
  scheduleChromeSyncPush,
  setChromeSyncEnabled,
} from './storage/chrome-sync.js';
import { initCloudSyncControls, scheduleCloudSyncPush } from './storage/cloud-sync.js';
import {
  getActiveWorkspace,
  lastRemovedUnsafeLinksCount,
  normalizeLoadedState,
  registerSaveListener,
  saveState,
  setState,
  state,
} from './state.js';
import { parseNetscapeBookmarksHtml } from './bookmarks.js';
import { BACKUP_SCHEMA_VERSION, validateBackupPayload } from './backup-schema.js';
import { applyDomTranslations, t } from './i18n.js';
import { showToast } from './utils.js';
import { renderWorkspacesBar } from './workspaces.js';
import { initGreetingAndFocus } from './clock.js';
import { widgetsManagerPopover } from './canvas.js';
import { computeNewWidgetPosition, renderAllWidgets } from './widgets/manager.js';
import { applyBackground, applyVisualSettings } from './appearance.js';
import { updateSearchShortcutHints } from './search.js';
import { updateWeather } from './weather.js';
import { renderQuote } from './quotes.js';

// ==========================================================================
// 5. BACKUP EXPORT & IMPORT (.JSON) + BROWSER BOOKMARK IMPORT (.HTML)
// ==========================================================================

const backupMenuBtn = document.getElementById('backup-menu-btn');
export const backupPopover = document.getElementById('backup-popover');
const exportJsonBtn = document.getElementById('export-json-btn');
const importJsonInput = document.getElementById('import-json-input');
const importBookmarksInput = document.getElementById('import-bookmarks-input');

export function applyRestoredState(sanitized, { skipSync = false } = {}) {
  setState(normalizeLoadedState(sanitized));
  saveState({ skipSync });

  applyDomTranslations();
  initGreetingAndFocus();
  applyVisualSettings();
  applyBackground();
  updateSearchShortcutHints();
  updateWeather();
  renderWorkspacesBar();
  renderAllWidgets();
  renderQuote();
}

export function initBackupControls() {
  backupMenuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    widgetsManagerPopover.classList.add('hidden');
    const addWidgetPopover = document.getElementById('add-widget-popover');
    if (addWidgetPopover) addWidgetPopover.classList.add('hidden');
    backupPopover.classList.toggle('hidden');
  });

  exportJsonBtn.addEventListener('click', async () => {
    const exportPayload = structuredClone(state);
    exportPayload.schemaVersion = BACKUP_SCHEMA_VERSION;
    exportPayload.exportedAt = new Date().toISOString();
    if (exportPayload.background?.customUrl === IDB_MARKER && cachedIdbBgDataUrl) {
      exportPayload.customBgDataUrl = cachedIdbBgDataUrl;
    }

    const dataStr = JSON.stringify(exportPayload, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const dateStr = new Date().toISOString().slice(0, 10);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dashboard-backup-${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);

    backupPopover.classList.add('hidden');
    showToast('✓ JSON backup downloaded successfully!');
  });

  importJsonInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || '{}'));
        const result = validateBackupPayload(parsed);
        if (!result.ok) {
          showToast(`⚠️ ${result.error}`);
          return;
        }
        if (!window.confirm(t('backup.confirmImport'))) {
          return;
        }

        const sanitized = result.value;
        if (sanitized.customBgDataUrl && typeof sanitized.customBgDataUrl === 'string') {
          await saveCustomBgToIDB(sanitized.customBgDataUrl);
          delete sanitized.customBgDataUrl;
          if (sanitized.background) sanitized.background.customUrl = IDB_MARKER;
        } else if (sanitized.background?.customUrl?.startsWith('data:')) {
          await saveCustomBgToIDB(sanitized.background.customUrl);
          sanitized.background.customUrl = IDB_MARKER;
        }

        applyRestoredState(sanitized);

        backupPopover.classList.add('hidden');
        const warningSuffix =
          result.warnings.length > 0
            ? ` (${result.warnings.length} warning(s): ${result.warnings.join(' ')})`
            : '';
        if (lastRemovedUnsafeLinksCount > 0) {
          showToast(
            `✓ Backup imported. ⚠️ ${lastRemovedUnsafeLinksCount} unsafe link(s) were skipped (only http/https allowed).${warningSuffix}`
          );
        } else {
          showToast(`✓ Backup imported and restored successfully!${warningSuffix}`);
        }
      } catch (err) {
        console.error('Invalid JSON file:', err);
        showToast('⚠️ Error: The JSON file is invalid.');
      } finally {
        importJsonInput.value = '';
      }
    };
    reader.readAsText(file);
  });

  if (importBookmarksInput) {
    importBookmarksInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const htmlText = String(ev.target?.result || '');
          const importedSubgroups = parseNetscapeBookmarksHtml(htmlText);

          if (importedSubgroups.length === 0) {
            showToast('⚠️ No valid bookmarks were found in the HTML file.');
            return;
          }

          const totalLinks = importedSubgroups.reduce((acc, sg) => acc + sg.items.length, 0);
          const activeWs = getActiveWorkspace();
          const position = computeNewWidgetPosition();

          activeWs.widgets.push({
            id: `w-links-bm-${Date.now()}`,
            type: 'links',
            title: 'Browser Bookmarks',
            visible: true,
            position: { ...position, width: 410, height: 450 },
            data: {
              viewMode: 'list',
              subgroups: importedSubgroups,
            },
          });

          saveState();
          renderAllWidgets();
          backupPopover.classList.add('hidden');
          showToast(`✓ Imported ${totalLinks} links into ${importedSubgroups.length} subgroups!`);
        } catch (err) {
          console.error('Error importing bookmarks:', err);
          showToast('⚠️ The bookmark file could not be read.');
        } finally {
          importBookmarksInput.value = '';
        }
      };
      reader.readAsText(file);
    });
  }

  // Auto-Sync Local File (File System Access API)
  const autoSyncConnectBtn = document.getElementById('autosync-connect-btn');
  const autoSyncNowBtn = document.getElementById('autosync-now-btn');
  const autoSyncDisconnectBtn = document.getElementById('autosync-disconnect-btn');

  loadSyncFileHandleFromIDB().then((handle) => {
    if (handle) {
      setAutoSyncFileHandle(handle);
    }
    updateAutoSyncUI();
  });

  // Cross-device sync hooks (Chrome Sync in extension + E2E Cloudflare Worker)
  registerSaveListener(scheduleChromeSyncPush);
  registerSaveListener(scheduleCloudSyncPush);

  if (isChromeSyncAvailable()) {
    const chromeSection = document.getElementById('chrome-sync-section');
    const chromeToggle = document.getElementById('chrome-sync-enable-toggle');
    const chromePushBtn = document.getElementById('chrome-sync-push-btn');
    const chromePullBtn = document.getElementById('chrome-sync-pull-btn');
    const chromeBadge = document.getElementById('chrome-sync-status-badge');

    const updateChromeBadge = (text, active = false) => {
      if (!chromeBadge) return;
      chromeBadge.textContent = text;
      chromeBadge.className = active
        ? 'text-[10px] font-mono px-1.5 py-0.5 rounded-sm bg-emerald-500/20 text-emerald-300'
        : 'text-[10px] font-mono px-1.5 py-0.5 rounded-sm bg-white/10 text-white/60';
    };

    if (chromeSection) chromeSection.classList.remove('hidden');
    if (chromeToggle) {
      chromeToggle.checked = isChromeSyncEnabled();
      updateChromeBadge(chromeToggle.checked ? 'On' : 'Off', chromeToggle.checked);
      chromeToggle.addEventListener('change', () => {
        setChromeSyncEnabled(chromeToggle.checked);
        updateChromeBadge(chromeToggle.checked ? 'On' : 'Off', chromeToggle.checked);
        if (chromeToggle.checked) {
          pushToChromeSync(state).catch(() => {});
        }
      });
    }

    chromePushBtn?.addEventListener('click', async () => {
      const res = await pushToChromeSync(state);
      if (res.ok) {
        updateChromeBadge('Synced', true);
        showToast('✓ Chrome Sync: saved!');
      } else {
        showToast(`⚠️ ${res.error}`);
      }
    });

    chromePullBtn?.addEventListener('click', async () => {
      const res = await pullFromChromeSync();
      if (res.ok) {
        applyRestoredState(res.state, { skipSync: true });
        updateChromeBadge('Synced', true);
        showToast('✓ Chrome Sync: restored!');
      } else {
        showToast(`⚠️ ${res.error}`);
      }
    });

    initChromeSync(
      () => state.updatedAt || 0,
      (remote) => applyRestoredState(remote, { skipSync: true })
    );
  }

  initCloudSyncControls(
    () => state,
    (remote) => applyRestoredState(remote, { skipSync: true })
  );

  if (autoSyncConnectBtn) {
    autoSyncConnectBtn.addEventListener('click', async () => {
      if (typeof window.showSaveFilePicker !== 'function') {
        showToast('⚠️ Auto-Sync requires Edge or Chrome (File System Access API).');
        return;
      }
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: 'focushub-sync.json',
          types: [
            {
              description: 'FocusHub JSON Sync File',
              accept: { 'application/json': ['.json'] },
            },
          ],
        });
        setAutoSyncFileHandle(handle);
        await saveSyncFileHandleToIDB(handle);
        const ok = await writeAutoSyncFile(true);
        if (ok) {
          showToast(`✓ Auto-Sync connected to “${handle.name}”!`);
        }
      } catch (err) {
        if (err?.name !== 'AbortError') {
          console.warn('Auto-Sync connect error:', err);
          showToast('⚠️ Could not link the sync file.');
        }
      }
    });
  }

  if (autoSyncNowBtn) {
    autoSyncNowBtn.addEventListener('click', async () => {
      const ok = await writeAutoSyncFile(true);
      if (ok) {
        showToast('✓ Synced to linked file!');
      }
    });
  }

  if (autoSyncDisconnectBtn) {
    autoSyncDisconnectBtn.addEventListener('click', async () => {
      await clearSyncFileHandleFromIDB();
      updateAutoSyncUI();
      showToast('Auto-Sync file disconnected.');
    });
  }

  document.addEventListener('click', (e) => {
    if (!backupPopover.contains(e.target) && !backupMenuBtn.contains(e.target)) {
      backupPopover.classList.add('hidden');
    }
  });
}
