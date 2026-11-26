import { Redirect, Stack } from 'expo-router';

import { ReminderScheduler } from '@/features/due/ReminderScheduler';
import { useAuth } from '@/features/auth/AuthProvider';

/**
 * Route guard (convenience only — Postgres is the authority in Phase 10+).
 * No session → login. Session without a business profile → onboarding.
 * The reminder scheduler mounts here so device notifications stay in step with
 * the due engine wherever the tailor is in the app.
 */
export default function AppLayout() {
  const { status, session } = useAuth();

  if (status === 'loading') return null;
  if (status === 'signedOut' || !session) return <Redirect href="/(auth)/login" />;
  if (!session.hasProfile) return <Redirect href="/(onboarding)/welcome" />;

  return (
    <>
      <ReminderScheduler />
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }} />
    </>
  );
}
