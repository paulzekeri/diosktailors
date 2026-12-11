import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import type { Unit } from '@/data';
import { useAuth } from '@/features/auth/AuthProvider';

export interface OnboardingDraft {
  businessName: string;
  whatsappInput: string;
  phoneInput: string;
  email: string;
  logoUrl?: string;
  address: string;
  country: string;
  state: string;
  town: string;
  instagram: string;
  facebook: string;
  tiktok: string;
  registrationInfo: string;
  unit: Unit;
  referrerCode: string;
  discoverableInDirectory: boolean;
}

const EMPTY: OnboardingDraft = {
  businessName: '',
  whatsappInput: '',
  phoneInput: '',
  email: '',
  logoUrl: undefined,
  address: '',
  country: 'Nigeria',
  state: 'Lagos',
  town: '',
  instagram: '',
  facebook: '',
  tiktok: '',
  registrationInfo: '',
  unit: 'inches',
  referrerCode: '',
  discoverableInDirectory: false,
};

interface OnboardingContextValue {
  draft: OnboardingDraft;
  update: (patch: Partial<OnboardingDraft>) => void;
  reset: () => void;
}

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const [draft, setDraft] = useState<OnboardingDraft>(() => ({
    ...EMPTY,
    email: session?.email ?? '',
  }));

  const value = useMemo<OnboardingContextValue>(
    () => ({
      draft,
      update: (patch) => setDraft((current) => ({ ...current, ...patch })),
      reset: () => setDraft({ ...EMPTY, email: session?.email ?? '' }),
    }),
    [draft, session?.email],
  );

  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
}

export function useOnboarding(): OnboardingContextValue {
  const context = useContext(OnboardingContext);
  if (!context) throw new Error('useOnboarding must be used inside <OnboardingProvider>');
  return context;
}
