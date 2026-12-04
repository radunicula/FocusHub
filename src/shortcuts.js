export const DEFAULT_SHORTCUTS = {
  search: 'ctrl+k',
  quickSearch: '/',
  undo: 'ctrl+z',
  toggleWidgets: 'alt+h',
  nextBackground: 'alt+b',
  lockLayout: 'alt+l',
};

export const SHORTCUT_ACTIONS = Object.keys(DEFAULT_SHORTCUTS);

const MODIFIER_KEYS = new Set(['control', 'ctrl', 'meta', 'alt', 'shift']);
const NAMED_KEYS = new Set([
  'escape',
  'enter',
  'tab',
  ' ',
  'backspace',
  'delete',
  'insert',
  'home',
  'end',
  'pageup',
  'pagedown',
  'arrowup',
  'arrowdown',
  'arrowleft',
  'arrowright',
]);

function isValidMainKey(k) {
  return k.length === 1 || /^f([1-9]|1[0-2])$/.test(k) || NAMED_KEYS.has(k);
}

export function normalizeShortcutString(str) {
  if (typeof str !== 'string') return null;
  const parts = str
    .toLowerCase()
    .split('+')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return null;

  let hasCtrl = false;
  let hasAlt = false;
  let hasShift = false;
  let mainKey = '';

  for (const part of parts) {
    if (part === 'ctrl' || part === 'control' || part === 'cmd' || part === 'meta') {
      hasCtrl = true;
    } else if (part === 'alt' || part === 'option') {
      hasAlt = true;
    } else if (part === 'shift') {
      hasShift = true;
    } else {
      if (mainKey) return null;
      const candidate = part === 'space' ? ' ' : part;
      if (!isValidMainKey(candidate)) return null;
      mainKey = candidate;
    }
  }

  if (!mainKey || MODIFIER_KEYS.has(mainKey)) return null;

  const out = [];
  if (hasCtrl) out.push('ctrl');
  if (hasAlt) out.push('alt');
  if (hasShift) out.push('shift');
  out.push(mainKey);
  return out.join('+');
}

export function formatShortcutEvent(e) {
  if (!e || typeof e.key !== 'string') return null;
  const rawKey = e.key.toLowerCase();
  if (MODIFIER_KEYS.has(rawKey)) return null;

  const parts = [];
  if (e.ctrlKey || e.metaKey) parts.push('ctrl');
  if (e.altKey) parts.push('alt');
  if (e.shiftKey && rawKey.length > 1) {
    // Only preserve explicit shift for multi-char keys (e.g. Shift+Tab) or non-symbols
    parts.push('shift');
  } else if (e.shiftKey && (e.ctrlKey || e.altKey || e.metaKey)) {
    parts.push('shift');
  }
  parts.push(rawKey);
  return normalizeShortcutString(parts.join('+'));
}

export function matchesShortcut(e, binding) {
  const normalized = normalizeShortcutString(binding);
  if (!normalized) return false;
  const pressed = formatShortcutEvent(e);
  return pressed === normalized;
}

export function sanitizeShortcuts(raw) {
  const result = { ...DEFAULT_SHORTCUTS };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return result;
  }
  for (const action of SHORTCUT_ACTIONS) {
    const normalized = normalizeShortcutString(raw[action]);
    if (normalized) {
      result[action] = normalized;
    }
  }
  return result;
}

export function formatShortcutDisplay(binding) {
  const normalized = normalizeShortcutString(binding);
  if (!normalized) return '';
  return normalized
    .split('+')
    .map((part) => {
      if (part === 'ctrl') return 'Ctrl';
      if (part === 'alt') return 'Alt';
      if (part === 'shift') return 'Shift';
      if (part === ' ') return 'Space';
      return part.length === 1 ? part.toUpperCase() : part[0].toUpperCase() + part.slice(1);
    })
    .join('+');
}
