/** Fill every [data-i18n] element with its localized message. */
export function localize(root: Document): void {
  root.documentElement.lang = chrome.i18n.getUILanguage();
  for (const element of root.querySelectorAll<HTMLElement>('[data-i18n]')) {
    const message = chrome.i18n.getMessage(element.dataset.i18n ?? '');
    if (element instanceof HTMLInputElement) element.value = message;
    else element.textContent = message;
  }
}
