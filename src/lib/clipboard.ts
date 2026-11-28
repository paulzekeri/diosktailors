import { Platform } from 'react-native';

type ClipboardCapableNavigator = Navigator & {
  clipboard?: { writeText: (text: string) => Promise<void> };
};

/**
 * Copy to the system clipboard.
 *
 * There is no clipboard dependency in the MVP bundle: the browser path uses the
 * async Clipboard API (available on localhost and https), native returns `false`
 * so the screen can offer "long-press to copy" instead of a dead button. A
 * clipboard package arrives only when the WhatsApp share sheet needs one.
 */
export async function copyText(text: string): Promise<boolean> {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return false;

  const clipboard = (navigator as ClipboardCapableNavigator).clipboard;
  if (!clipboard?.writeText) return false;

  try {
    await clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
