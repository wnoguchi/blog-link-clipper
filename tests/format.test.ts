import { describe, expect, it } from 'vitest';
import { formatLink, type Format, type Options } from '../src/lib/format';
import { cleanUrl } from '../src/lib/url';

const options: Options = {
  targetBlankCheckBox: true,
  clipWithListTagCheckBox: false,
  noNewlineCheckBox: true,
  shorten: false,
};
const page = { title: 'A [b] | c', url: 'https://example.com/' };

describe('formatLink', () => {
  it.each<[Format, string]>([
    ['simple', 'A [b] | c\nhttps://example.com/'],
    ['blog', '<a href="https://example.com/" target="_blank" rel="noopener">A [b] | c</a>'],
    ['markdown', '[A [b] | c](https://example.com/)'],
    ['redmine', '"A [b] | c":https://example.com/'],
    ['media', '[https://example.com/ A [b] | c]'],
    ['jira', '[A \\[b\\] &#124; c|https://example.com/]'],
    ['rest', '`A [b] | c <https://example.com/>`_'],
    ['puki', '[[A [b] | c:https://example.com/]]'],
    ['dokuwiki', '[[https://example.com/|A [b] | c]]'],
    ['hatena', '[https://example.com/:title]'],
  ])('%s', (format, expected) => {
    expect(formatLink(format, page, options)).toBe(expected);
  });

  it('wraps in <li> and omits target', () => {
    const custom = { ...options, targetBlankCheckBox: false, clipWithListTagCheckBox: true };
    expect(formatLink('blog', page, custom)).toBe(
      '<li><a href="https://example.com/">A [b] | c</a></li>',
    );
  });

  it('appends a newline by default', () => {
    const custom = { ...options, noNewlineCheckBox: false };
    expect(formatLink('markdown', { title: 't', url: 'u' }, custom)).toBe('[t](u)\n');
  });
});

describe('cleanUrl', () => {
  it.each([
    ['https://www.amazon.co.jp/name/dp/B000000001/ref=sr_1_1?q=x', 'https://www.amazon.co.jp/dp/B000000001'],
    ['https://www.amazon.com/gp/product/B000000002/ref=x', 'https://www.amazon.com/dp/B000000002'],
    ['https://www.amazon.co.jp/exec/obidos/ASIN/4000000000/foo', 'https://www.amazon.co.jp/dp/4000000000'],
    ['https://redmine.example.com/issues/12?issue_count=3&issue_position=2', 'https://redmine.example.com/issues/12'],
    ['https://example.com/dp/abc?x=1', 'https://example.com/dp/abc?x=1'],
  ])('%s', (input, expected) => {
    expect(cleanUrl(input)).toBe(expected);
  });
});
