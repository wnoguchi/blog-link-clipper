// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import html from '../src/popup.html?raw';
import { initPopup } from '../src/popup';

const writeText = vi.fn<(text: string) => Promise<void>>();

const $ = <T extends HTMLElement = HTMLInputElement>(id: string) => document.getElementById(id) as T;
const text = () => $<HTMLTextAreaElement>('text').value;
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

beforeEach(() => {
  document.documentElement.innerHTML = html.replace(/<script.*<\/script>/, '');
  localStorage.clear();
  writeText.mockReset().mockResolvedValue();
  document.execCommand = () => false;
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  vi.stubGlobal('chrome', {
    i18n: { getMessage: (key: string) => key, getUILanguage: () => 'ja' },
    tabs: { query: async () => [{ title: 'Title', url: 'https://example.com/' }] },
  });
});

afterEach(() => vi.unstubAllGlobals());

describe('popup', () => {
  it('copies the simple format on first open', async () => {
    await initPopup();
    expect(writeText).toHaveBeenCalledExactlyOnceWith('Title\nhttps://example.com/\n');
    expect($('notice').textContent).toBe('success_message');
    expect($('notice').dataset.kind).toBe('success');
    expect($('targetBlankCheckBox').disabled).toBe(true);
    expect($('copyButton').value).toBe('copy_button');
  });

  it('restores settings saved by the old version', async () => {
    localStorage.setItem('jsonStore', JSON.stringify({
      format: 'blog',
      options: {
        targetBlankCheckBox: false,
        clipWithListTagCheckBox: true,
        noNewlineCheckBox: true,
        shorten: false,
        shortenSecure: false,
      },
    }));
    await initPopup();
    expect(text()).toBe('<li><a href="https://example.com/">Title</a></li>');
    expect($('targetBlankCheckBox').disabled).toBe(false);
  });

  it.each(['{}', 'broken', 'null', '{"format":"nope"}', '{"format":"markdown"}'])(
    'tolerates stored value %s',
    async (stored) => {
      localStorage.setItem('jsonStore', stored);
      await initPopup();
      expect(text()).not.toBe('');
    },
  );

  it('saves and re-renders on change without copying', async () => {
    await initPopup();
    $('markdownFormat').click();
    await vi.waitFor(() => expect(text()).toBe('[Title](https://example.com/)\n'));
    expect(JSON.parse(localStorage.getItem('jsonStore')!).format).toBe('markdown');
    expect(writeText).toHaveBeenCalledOnce();
  });

  it('waits for the short URL before copying', async () => {
    localStorage.setItem('jsonStore', '{"format":"markdown","options":{"shorten":true}}');
    let respond!: (response: Response) => void;
    vi.stubGlobal('fetch', () => new Promise<Response>((resolve) => (respond = resolve)));
    const done = initPopup();
    await vi.waitFor(() => expect(respond).toBeDefined());
    expect(writeText).not.toHaveBeenCalled();
    expect($('copyButton').disabled).toBe(true);
    respond(reply({ short_url: 'https://pg1x.link/a' }));
    await done;
    expect(writeText).toHaveBeenCalledExactlyOnceWith('[Title](https://pg1x.link/a)\n');
  });

  it('ignores a stale short URL and copies the newest selection', async () => {
    localStorage.setItem('jsonStore', '{"format":"markdown","options":{"shorten":true}}');
    let respond!: (response: Response) => void;
    vi.stubGlobal('fetch', () => new Promise<Response>((resolve) => (respond = resolve)));
    const done = initPopup();
    await vi.waitFor(() => expect(respond).toBeDefined());
    $('shorten').click();
    respond(reply({ short_url: 'https://pg1x.link/stale' }));
    await done;
    expect(text()).toBe('[Title](https://example.com/)\n');
    expect(writeText).toHaveBeenCalledExactlyOnceWith('[Title](https://example.com/)\n');
  });

  it('keeps the long URL and reports a shortening error', async () => {
    localStorage.setItem('jsonStore', '{"format":"markdown","options":{"shorten":true}}');
    vi.stubGlobal('fetch', async () => reply({ error: 'denied' }, 403));
    await initPopup();
    expect(text()).toBe('[Title](https://example.com/)\n');
    expect($('notice').textContent).toBe('{"error":"denied"}');
    expect($('notice').dataset.kind).toBe('error');
    expect(writeText).toHaveBeenCalledExactlyOnceWith('[Title](https://example.com/)\n');
  });

  it('retries the copy on open until the popup accepts it', async () => {
    writeText.mockRejectedValueOnce(new Error('not focused')).mockRejectedValueOnce(new Error('not focused'));
    await initPopup();
    expect(writeText).toHaveBeenCalledTimes(3);
    expect($('notice').textContent).toBe('success_message');
  });

  it('leaves the clipboard alone when the URL is unavailable', async () => {
    chrome.tabs.query = (async () => [{}]) as unknown as typeof chrome.tabs.query;
    await initPopup();
    expect(writeText).not.toHaveBeenCalled();
    expect($('notice').textContent).toBe('');
  });
});
