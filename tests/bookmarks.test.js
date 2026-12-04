import { describe, it, expect } from 'vitest';
import { parseNetscapeBookmarksHtml } from '../src/bookmarks.js';

describe('parseNetscapeBookmarksHtml', () => {
  it('parses folder bookmarks, filters unsafe links, and slices long titles', () => {
    const longTitle = 'A'.repeat(60);
    const longFolder = 'F'.repeat(40);
    const html = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
      <DL>
        <DT><H3>${longFolder}</H3>
        <DL>
          <DT><A HREF="https://example.com">${longTitle}</A>
          <DT><A HREF="javascript:alert(1)">Bad Link</A>
        </DL>
      </DL>`;

    const subgroups = parseNetscapeBookmarksHtml(html);
    expect(subgroups).toHaveLength(1);
    expect(subgroups[0].title).toHaveLength(32);
    expect(subgroups[0].items).toHaveLength(1);
    expect(subgroups[0].items[0].url).toBe('https://example.com');
    expect(subgroups[0].items[0].title).toHaveLength(48);
  });

  it('collects loose links under Imported Bookmarks when no folders exist', () => {
    const html = `
      <a href="https://github.com">GitHub</a>
      <a href="data:text/html,hi">Unsafe</a>
    `;

    const subgroups = parseNetscapeBookmarksHtml(html);
    expect(subgroups).toHaveLength(1);
    expect(subgroups[0].title).toBe('Imported Bookmarks');
    expect(subgroups[0].items).toHaveLength(1);
    expect(subgroups[0].items[0]).toMatchObject({
      title: 'GitHub',
      url: 'https://github.com',
    });
  });

  it('returns empty array for garbage input', () => {
    expect(parseNetscapeBookmarksHtml('not bookmarks at all <<<>>>')).toEqual([]);
  });
});
