type ClipboardCapableNavigator = Navigator & {
  clipboard?: { writeText: (text: string) => Promise<void> };
};

/**
 * Copy to the system clipboard using the browser Clipboard API.
 */
export async function copyText(text: string): Promise<boolean> {
  if (typeof navigator === 'undefined') return false;

  const clipboard = (navigator as ClipboardCapableNavigator).clipboard;
  if (!clipboard?.writeText) return false;

  try {
    await clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
