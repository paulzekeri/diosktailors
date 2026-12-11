import { Navigate, Outlet } from 'react-router-dom';

import { useAuth } from '@/features/auth/AuthProvider';
import { ReminderScheduler } from '@/features/due/ReminderScheduler';
import { PromoModal } from '@/components/ui/PromoModal';

/**
 * Route guard: no session -> login, session without business profile -> onboarding.
 * ReminderScheduler mounts here so reminder sync stays active across all app routes.
 */
export function AppGuardLayout() {
  const { status, session } = useAuth();

  if (status === 'loading') return null;
  if (status === 'signedOut' || !session) return <Navigate to="/login" replace />;
  if (session.isAdmin) return <Navigate to="/admin" replace />;
  if (session.role === 'marketer') return <Navigate to="/marketer" replace />;
  if (!session.hasProfile) return <Navigate to="/onboarding/welcome" replace />;

  return (
    <>
      <ReminderScheduler />
      <PromoModal />
      <Outlet />
    </>
  );
}
