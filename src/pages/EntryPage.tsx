import { Navigate } from 'react-router-dom';

import { useAuth } from '@/features/auth/AuthProvider';

/**
 * Entry route: signed-out visitors land on About DIOKS (`/about`), while
 * signed-in users go straight to their studio (`/home`) or onboarding.
 */
export function EntryPage() {
  const { status, session } = useAuth();

  if (status === 'loading') return null;
  if (status === 'signedIn' && session) {
    if (session.isAdmin) return <Navigate to="/admin" replace />;
    if (session.role === 'marketer') return <Navigate to="/marketer" replace />;
    return <Navigate to={session.hasProfile ? '/home' : '/onboarding/welcome'} replace />;
  }
  return <Navigate to="/about" replace />;
}
