/** Copy the textarea content. Resolves to false if the browser refused. */
export async function copyFrom(textarea: HTMLTextAreaElement): Promise<boolean> {
  textarea.focus();
  textarea.select();
  try {
    await navigator.clipboard.writeText(textarea.value);
    return true;
  } catch {
    // Fall back to the legacy API, which copies the current selection.
    return document.execCommand('copy');
  }
}
