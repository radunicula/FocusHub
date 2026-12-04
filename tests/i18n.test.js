import { describe, it, expect, beforeEach } from 'vitest';
import {
  DEFAULT_LANG,
  TRANSLATIONS,
  applyDomTranslations,
  getLang,
  getLocale,
  setLang,
  t,
} from '../src/i18n.js';

describe('i18n', () => {
  beforeEach(() => {
    setLang(DEFAULT_LANG);
  });

  it('defaults to Romanian and switches cleanly between ro and en', () => {
    expect(DEFAULT_LANG).toBe('ro');
    expect(getLang()).toBe('ro');
    expect(getLocale()).toBe('ro-RO');

    setLang('en');
    expect(getLang()).toBe('en');
    expect(getLocale()).toBe('en-US');

    setLang('invalid');
    expect(getLang()).toBe('ro');
  });

  it('keeps complete key parity between ro and en translations', () => {
    const roKeys = Object.keys(TRANSLATIONS.ro).sort();
    const enKeys = Object.keys(TRANSLATIONS.en).sort();
    expect(roKeys).toEqual(enKeys);
  });

  it('interpolates template variables and falls back gracefully', () => {
    setLang('ro');
    expect(t('clock.week', { n: 49 })).toBe('Săpt. 49');
    setLang('en');
    expect(t('clock.week', { n: 49 })).toBe('Week 49');
    expect(t('nonexistent.key')).toBe('nonexistent.key');
  });

  it('applies translations to DOM elements via data-i18n attributes', () => {
    document.body.innerHTML = `
      <button id="b" data-i18n="header.arrange" data-i18n-title="header.arrangeTitle" data-i18n-aria="header.widgets"></button>
      <input id="inp" data-i18n-placeholder="habits.addPlaceholder" />
    `;
    setLang('ro');
    applyDomTranslations(document);
    expect(document.documentElement.lang).toBe('ro');
    expect(document.getElementById('b').textContent).toBe('Aranjează');
    expect(document.getElementById('b').getAttribute('title')).toContain('Aranjează');
    expect(document.getElementById('b').getAttribute('aria-label')).toBe('Panouri');
    expect(document.getElementById('inp').getAttribute('placeholder')).toContain('Nume obicei');

    setLang('en');
    applyDomTranslations(document);
    expect(document.getElementById('b').textContent).toBe('Arrange');
  });
});
