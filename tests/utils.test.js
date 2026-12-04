import { describe, it, expect } from 'vitest';
import {
  normalizeUrl,
  isSafeLinkUrl,
  extractDomain,
  escapeHtml,
  getISOWeekNumber,
} from '../src/utils.js';

describe('utils', () => {
  describe('normalizeUrl', () => {
    it('returns fallback URL for empty input', () => {
      expect(normalizeUrl('')).toBe('https://example.com');
      expect(normalizeUrl('   ')).toBe('https://example.com');
    });

    it('prepends https:// when protocol is missing', () => {
      expect(normalizeUrl('github.com')).toBe('https://github.com');
    });

    it('preserves existing http/https protocol', () => {
      expect(normalizeUrl('http://x.com')).toBe('http://x.com');
      expect(normalizeUrl('https://x.com/path')).toBe('https://x.com/path');
    });
  });

  describe('isSafeLinkUrl', () => {
    it('allows http and https URLs', () => {
      expect(isSafeLinkUrl('https://example.com')).toBe(true);
      expect(isSafeLinkUrl('http://localhost:8000')).toBe(true);
    });

    it('rejects unsafe schemes and non-strings', () => {
      expect(isSafeLinkUrl('javascript:alert(1)')).toBe(false);
      expect(isSafeLinkUrl('data:text/html,x')).toBe(false);
      expect(isSafeLinkUrl('')).toBe(false);
      expect(isSafeLinkUrl(123)).toBe(false);
    });
  });

  describe('extractDomain', () => {
    it('extracts hostname from valid URL', () => {
      expect(extractDomain('https://sub.example.com/page')).toBe('sub.example.com');
    });

    it('falls back to example.com for invalid URL', () => {
      expect(extractDomain('not-a-url')).toBe('example.com');
    });
  });

  describe('escapeHtml', () => {
    it('escapes HTML special characters including quotes', () => {
      const escaped = escapeHtml('<img src=x onerror=alert(1)>');
      expect(escaped).toContain('&lt;img');
      expect(escaped).not.toContain('<img');
      expect(escapeHtml('"\'&')).toBe('&quot;&#39;&amp;');
      expect(escapeHtml(null)).toBe('');
      expect(escapeHtml(0)).toBe('0');
    });
  });

  describe('getISOWeekNumber', () => {
    it('calculates ISO 8601 week numbers accurately', () => {
      expect(getISOWeekNumber(new Date(2026, 0, 1))).toBe(1);
      expect(getISOWeekNumber(new Date(2024, 11, 30))).toBe(1);
      expect(getISOWeekNumber(new Date(2021, 0, 3))).toBe(53);
    });
  });
});
