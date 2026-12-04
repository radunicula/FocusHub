// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';

describe('generated service worker (sw.js)', () => {
  const rootDir = process.cwd();
  const swText = fs.readFileSync(path.join(rootDir, 'sw.js'), 'utf8');

  it('replaces template placeholders', () => {
    expect(swText).not.toContain('__CACHE_VERSION__');
    expect(swText).not.toContain('__PRECACHE_URLS__');
  });

  it('precaches existing files including index.html and app.js', () => {
    const match = swText.match(/const PRECACHE_URLS = (\[[\s\S]*?\]);/);
    expect(match).not.toBeNull();

    const urls = JSON.parse(match[1]);
    expect(urls).toContain('index.html');
    expect(urls).toContain('app.js');

    for (const entry of urls) {
      if (entry === './') continue;
      expect(fs.existsSync(path.join(rootDir, entry))).toBe(true);
    }
  });
});
