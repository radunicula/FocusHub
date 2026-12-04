import { t } from './i18n.js';
import { updateSearchShortcutHints } from './search.js';
import {
  DEFAULT_SHORTCUTS,
  SHORTCUT_ACTIONS,
  formatShortcutDisplay,
  formatShortcutEvent,
  sanitizeShortcuts,
} from './shortcuts.js';
import { saveState, state } from './state.js';
import { escapeHtml, showToast } from './utils.js';

export function initShortcutsModal() {
  const modal = document.getElementById('shortcuts-modal');
  const openBtn = document.getElementById('open-shortcuts-btn');
  const closeBtn = document.getElementById('shortcuts-close-btn');
  const resetBtn = document.getElementById('shortcuts-reset-btn');
  const listEl = document.getElementById('shortcuts-list');
  const visualPopover = document.getElementById('visual-settings-popover');
  if (!modal || !openBtn || !listEl) return;

  let recordingAction = null;

  function renderList() {
    state.shortcuts = sanitizeShortcuts(state.shortcuts);
    listEl.innerHTML = '';

    SHORTCUT_ACTIONS.forEach((action) => {
      const row = document.createElement('div');
      row.className =
        'flex items-center justify-between gap-2 rounded-xl bg-white/5 border border-white/10 px-3 py-2';

      const label = document.createElement('span');
      label.className = 'text-xs text-white/85';
      label.textContent = t(`shortcuts.action.${action}`);

      const isRecording = recordingAction === action;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `font-mono text-[11px] px-2.5 py-1 rounded-lg border transition-colors ${
        isRecording
          ? 'bg-accent-500/25 border-accent-400 text-accent-200 animate-pulse'
          : 'bg-black/30 border-white/15 text-white/90 hover:border-accent-400/60'
      }`;
      btn.innerHTML = escapeHtml(
        isRecording ? t('shortcuts.pressKeys') : formatShortcutDisplay(state.shortcuts[action])
      );
      btn.addEventListener('click', () => {
        recordingAction = isRecording ? null : action;
        renderList();
      });

      row.appendChild(label);
      row.appendChild(btn);
      listEl.appendChild(row);
    });
  }

  function closeModal() {
    recordingAction = null;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  openBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (visualPopover) visualPopover.classList.add('hidden');
    recordingAction = null;
    renderList();
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  });

  if (closeBtn) closeBtn.addEventListener('click', closeModal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      recordingAction = null;
      state.shortcuts = { ...DEFAULT_SHORTCUTS };
      saveState();
      updateSearchShortcutHints();
      renderList();
      showToast(t('shortcuts.resetDone'));
    });
  }

  document.addEventListener('keydown', (e) => {
    if (modal.classList.contains('hidden')) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (recordingAction) {
        recordingAction = null;
        renderList();
      } else {
        closeModal();
      }
      return;
    }

    if (!recordingAction) return;
    e.preventDefault();
    e.stopPropagation();

    const combo = formatShortcutEvent(e);
    if (!combo) return;

    const conflict = SHORTCUT_ACTIONS.find(
      (act) => act !== recordingAction && state.shortcuts[act] === combo
    );
    if (conflict) {
      showToast(t('shortcuts.conflict', { key: formatShortcutDisplay(combo) }));
      return;
    }

    state.shortcuts[recordingAction] = combo;
    recordingAction = null;
    saveState();
    updateSearchShortcutHints();
    renderList();
    showToast(t('shortcuts.saved', { key: formatShortcutDisplay(combo) }));
  });
}
