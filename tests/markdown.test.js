import { describe, it, expect, vi } from 'vitest';
import { setLang } from '../src/i18n.js';
import { renderMarkdownToElement } from '../src/widgets/markdown.js';

describe('renderMarkdownToElement', () => {
  it('renders headings and bold text', () => {
    const container = document.createElement('div');
    renderMarkdownToElement(container, '# Title\n\n**b**', () => {});

    const h1 = container.querySelector('h1');
    const strong = container.querySelector('strong');
    expect(h1?.textContent).toBe('Title');
    expect(strong?.textContent).toBe('b');
  });

  it('escapes raw HTML script tags without creating script elements', () => {
    const container = document.createElement('div');
    renderMarkdownToElement(container, '<script>alert(1)</script>', () => {});

    expect(container.querySelector('script')).toBeNull();
    expect(container.textContent).toContain('<script>alert(1)</script>');
  });

  it('blocks javascript: links and renders safe https links with noopener', () => {
    const container = document.createElement('div');
    renderMarkdownToElement(
      container,
      '[bad](javascript:alert(1))\n[good](https://a.com)',
      () => {}
    );

    const anchors = container.querySelectorAll('a');
    expect(anchors).toHaveLength(1);
    expect(anchors[0].getAttribute('href')).toBe('https://a.com');
    expect(anchors[0].getAttribute('target')).toBeNull();
    expect(anchors[0].getAttribute('rel')).toContain('noopener');
  });

  it('prevents attribute breakout XSS in markdown link URLs', () => {
    const container = document.createElement('div');
    renderMarkdownToElement(container, '[x](https://a.com"onmouseover="alert(1))', () => {});

    expect(container.querySelector('[onmouseover]')).toBeNull();
    expect(container.innerHTML).not.toContain('"onmouseover="');
  });

  it('renders task checkboxes and calls callback with line index and checked state', () => {
    const container = document.createElement('div');
    const onToggle = vi.fn();
    renderMarkdownToElement(container, '- [ ] task', onToggle);

    const checkbox = container.querySelector('input[type="checkbox"]');
    expect(checkbox).not.toBeNull();
    expect(checkbox.checked).toBe(false);

    checkbox.checked = true;
    checkbox.dispatchEvent(new Event('change'));
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(onToggle).toHaveBeenCalledWith(0, true);
  });

  it('renders placeholder paragraph when text is empty', () => {
    const container = document.createElement('div');
    setLang('en');
    renderMarkdownToElement(container, '   ', () => {});
    expect(container.querySelector('p')?.textContent).toContain('Empty note');

    setLang('ro');
    renderMarkdownToElement(container, '   ', () => {});
    expect(container.querySelector('p')?.textContent).toContain('Notiță goală');
  });
});
