import { Redirect } from 'expo-router';

import { useAuth } from '@/features/auth/AuthProvider';

/**
 * Entry route (R2.1, client direction): DIOKS opens on the sign-in screen, the
 * way most apps do. The marketing page still exists — it is reachable from login
 * as "About DIOKS" and lives at `/about`, because it doubles as the public and
 * referral link.
 */
export default function EntryRoute() {
  const { status, session } = useAuth();

  if (status === 'loading') return null;
  if (status === 'signedIn' && session) {
    return <Redirect href={session.hasProfile ? '/home' : '/(onboarding)/welcome'} />;
  }
  return <Redirect href="/(auth)/login" />;
}
