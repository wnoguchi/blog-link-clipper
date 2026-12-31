import { copyFrom } from './lib/clipboard';
import { formatLink, isFormat, type Page } from './lib/format';
import { localize } from './lib/i18n';
import { shortenUrl } from './lib/shorten';
import { loadSettings, saveSettings, type Settings } from './lib/storage';
import { cleanUrl } from './lib/url';

const NOTICE_DURATION_MS = 5000;
const COPY_RETRY_INTERVAL_MS = 100;
const COPY_ATTEMPTS = 15;

function byId<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.getElementById(id);
  if (!(element instanceof type)) throw new Error(`Missing element: #${id}`);
  return element;
}

async function getActivePage(): Promise<Page> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return { title: tab?.title ?? '', url: cleanUrl(tab?.url ?? '') };
}

export async function initPopup(): Promise<void> {
  const textarea = byId('text', HTMLTextAreaElement);
  const copyButton = byId('copyButton', HTMLInputElement);
  const notice = byId('notice', HTMLSpanElement);
  const targetBlank = byId('targetBlankCheckBox', HTMLInputElement);
  const listTag = byId('clipWithListTagCheckBox', HTMLInputElement);
  const noNewline = byId('noNewlineCheckBox', HTMLInputElement);
  const shorten = byId('shorten', HTMLInputElement);
  const radios = [...document.querySelectorAll<HTMLInputElement>('input[name="format"]')];

  let noticeTimer: ReturnType<typeof setTimeout> | undefined;
  function showNotice(message: string, kind: 'success' | 'error'): void {
    clearTimeout(noticeTimer);
    notice.textContent = message;
    notice.dataset.kind = kind;
    if (message) {
      noticeTimer = setTimeout(() => (notice.textContent = ''), NOTICE_DURATION_MS);
    }
  }

  function readSettings(): Settings {
    const format = radios.find((radio) => radio.checked)?.value;
    return {
      format: isFormat(format) ? format : 'simple',
      options: {
        targetBlankCheckBox: targetBlank.checked,
        clipWithListTagCheckBox: listTag.checked,
        noNewlineCheckBox: noNewline.checked,
        shorten: shorten.checked,
      },
    };
  }

  /** The blog-only options are disabled for every other format. */
  function updateDisabledState({ format }: Settings): void {
    targetBlank.disabled = listTag.disabled = format !== 'blog';
  }

  function applySettings(settings: Settings): void {
    for (const radio of radios) radio.checked = radio.value === settings.format;
    targetBlank.checked = settings.options.targetBlankCheckBox;
    listTag.checked = settings.options.clipWithListTagCheckBox;
    noNewline.checked = settings.options.noNewlineCheckBox;
    shorten.checked = settings.options.shorten;
    updateDisabledState(settings);
  }

  localize(document);
  applySettings(loadSettings());

  const page = getActivePage();
  let latestRender = 0;
  let pending: Promise<void>;
  let shortenFailed = false;

  async function render(): Promise<void> {
    const id = ++latestRender;
    const { format, options } = readSettings();
    copyButton.disabled = true;

    let { title, url } = await page;
    let error = '';
    if (options.shorten && url) {
      try {
        url = await shortenUrl(url);
      } catch (cause) {
        error = cause instanceof Error ? cause.message : String(cause);
      }
    }

    // A newer selection was made while waiting; let that one win.
    if (id !== latestRender) return;

    textarea.value = formatLink(format, { title, url }, options);
    copyButton.disabled = false;
    shortenFailed = error !== '';
    showNotice(error, 'error');
  }

  function showCopied(): void {
    showNotice(chrome.i18n.getMessage('success_message'), 'success');
  }

  async function copy(): Promise<void> {
    if (await copyFrom(textarea)) showCopied();
  }

  /** The popup may not have focus right after opening, so retry for a while. */
  async function copyOnOpen(): Promise<void> {
    for (let attempt = 0; attempt < COPY_ATTEMPTS; attempt++) {
      if (await copyFrom(textarea)) {
        // Keep a shortening error visible; the long URL was copied instead.
        if (!shortenFailed) showCopied();
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, COPY_RETRY_INTERVAL_MS));
    }
  }

  for (const control of [...radios, targetBlank, listTag, noNewline, shorten]) {
    control.addEventListener('change', () => {
      const settings = readSettings();
      saveSettings(settings);
      updateDisabledState(settings);
      pending = render();
    });
  }
  copyButton.addEventListener('click', () => void copy());

  // Copy once on open, after the text is ready. Shortening takes a while, and
  // the selection may change in the meantime, so wait for the newest render.
  pending = render();
  let awaited: Promise<void>;
  do {
    awaited = pending;
    await awaited;
  } while (awaited !== pending);

  // Do not overwrite a shortening error with the success message.
  // Leave the clipboard alone if the browser did not tell us the URL.
  if ((await page).url) await copyOnOpen();
}
