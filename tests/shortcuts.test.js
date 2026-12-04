import { describe, it, expect } from 'vitest';
import {
  DEFAULT_SHORTCUTS,
  formatShortcutDisplay,
  formatShortcutEvent,
  matchesShortcut,
  normalizeShortcutString,
  sanitizeShortcuts,
} from '../src/shortcuts.js';

describe('shortcuts', () => {
  it('normalizes shortcut strings in canonical modifier order', () => {
    expect(normalizeShortcutString('Alt+Ctrl+K')).toBe('ctrl+alt+k');
    expect(normalizeShortcutString('Shift+Space')).toBe('shift+ ');
    expect(normalizeShortcutString('/')).toBe('/');
    expect(normalizeShortcutString('ctrl')).toBeNull();
    expect(normalizeShortcutString('')).toBeNull();
  });

  it('formats and matches KeyboardEvent-like objects', () => {
    const evCtrlK = { key: 'k', ctrlKey: true, metaKey: false, altKey: false, shiftKey: false };
    expect(formatShortcutEvent(evCtrlK)).toBe('ctrl+k');
    expect(matchesShortcut(evCtrlK, 'Ctrl+K')).toBe(true);
    expect(matchesShortcut(evCtrlK, 'alt+k')).toBe(false);

    const evSlash = { key: '/', ctrlKey: false, metaKey: false, altKey: false, shiftKey: false };
    expect(matchesShortcut(evSlash, '/')).toBe(true);

    // Modifier-only press returns null
    expect(
      formatShortcutEvent({ key: 'Control', ctrlKey: true, altKey: false, shiftKey: false })
    ).toBeNull();
  });

  it('sanitizes partial or invalid shortcut maps onto defaults', () => {
    const sanitized = sanitizeShortcuts({
      search: 'Alt+S',
      undo: 'bad++',
      unknown: 'ctrl+x',
    });
    expect(sanitized.search).toBe('alt+s');
    expect(sanitized.undo).toBe(DEFAULT_SHORTCUTS.undo);
    expect(sanitized.unknown).toBeUndefined();
  });

  it('formats human-readable shortcut labels', () => {
    expect(formatShortcutDisplay('ctrl+k')).toBe('Ctrl+K');
    expect(formatShortcutDisplay('alt+shift+h')).toBe('Alt+Shift+H');
    expect(formatShortcutDisplay('/')).toBe('/');
  });
});
