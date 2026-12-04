import { extractDomain, isSafeLinkUrl } from './utils.js';

export function parseNetscapeBookmarksHtml(htmlText) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlText, 'text/html');
  const subgroups = [];
  const looseLinks = [];

  const folders = doc.querySelectorAll('dt > h3');
  folders.forEach((h3) => {
    const folderTitle = (h3.textContent || '').trim() || 'Folder';
    const parentDt = h3.parentElement;
    const dl = parentDt?.querySelector(':scope > dl') || h3.nextElementSibling;
    if (!dl || dl.tagName.toLowerCase() !== 'dl') return;

    const directAnchors = dl.querySelectorAll(':scope > dt > a, :scope > a');
    const items = [];
    directAnchors.forEach((a) => {
      const href = (a.getAttribute('href') || '').trim();
      if (!isSafeLinkUrl(href)) return;
      const title = (a.textContent || '').trim() || extractDomain(href);
      items.push({
        id: `lnk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: title.slice(0, 48),
        url: href,
      });
    });

    if (items.length > 0) {
      subgroups.push({
        id: `sg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: folderTitle.slice(0, 32),
        collapsed: false,
        items,
      });
    }
  });

  // Handle cases with no structured folders or links outside folders
  if (subgroups.length === 0) {
    doc.querySelectorAll('a[href]').forEach((a) => {
      const href = (a.getAttribute('href') || '').trim();
      if (!isSafeLinkUrl(href)) return;
      const title = (a.textContent || '').trim() || extractDomain(href);
      looseLinks.push({
        id: `lnk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: title.slice(0, 48),
        url: href,
      });
    });
  }

  if (looseLinks.length > 0) {
    subgroups.push({
      id: `sg-${Date.now()}-loose`,
      title: 'Imported Bookmarks',
      collapsed: false,
      items: looseLinks,
    });
  }

  return subgroups;
}
