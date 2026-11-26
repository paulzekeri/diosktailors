import { Redirect } from 'expo-router';

/**
 * The bin moved to `/trash` in P7 (screen 40): it now shows the 30-day countdown
 * and "delete now". This route stays so old links and the customers-tab shortcut
 * keep working.
 */
export default function DeletedCustomersRedirect() {
  return <Redirect href={'/trash' as never} />;
}
