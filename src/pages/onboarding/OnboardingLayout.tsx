import { Navigate, Outlet } from 'react-router-dom';

import { useAuth } from '@/features/auth/AuthProvider';
import { OnboardingProvider } from '@/features/onboarding/OnboardingProvider';

export function OnboardingLayout() {
  const { status, session } = useAuth();

  if (status === 'loading') return null;
  if (status === 'signedOut' || !session) return <Navigate to="/login" replace />;

  return (
    <OnboardingProvider>
      <Outlet />
    </OnboardingProvider>
  );
}
