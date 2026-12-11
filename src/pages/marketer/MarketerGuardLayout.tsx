import { Navigate, Outlet } from 'react-router-dom';

import { useAuth } from '@/features/auth/AuthProvider';

export function MarketerGuardLayout() {
  const { status, session } = useAuth();

  if (status === 'loading') return null;
  if (status === 'signedOut' || !session) return <Navigate to="/login" replace />;
  if (session.isAdmin) return <Navigate to="/admin" replace />;
  if (session.role !== 'marketer') {
    return <Navigate to={session.hasProfile ? '/home' : '/onboarding/welcome'} replace />;
  }

  return <Outlet />;
}
