import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '@/data';
import { useAuth } from '@/features/auth/AuthProvider';
import { colors, radius, spacing } from '@/theme';

const DISPLAY_ORDER = ['basic', 'standard', 'trialing', 'secretary', 'staff', 'marketer', 'support', 'expired', 'new'] as const;

type DemoItem = {
  key: string;
  email: string;
  password: string;
  label: string;
  hint: string;
  isAdmin?: boolean;
};

const ALL_ACCOUNTS: ReadonlyArray<DemoItem> = [
  ...DISPLAY_ORDER.map((k) => {
    const found = DEMO_ACCOUNTS.find((a) => a.key === k)!;
    return { ...found, password: DEMO_PASSWORD, isAdmin: false };
  }),
  {
    key: 'admin',
    email: 'admin@dioks.app',
    password: 'admin123',
    label: 'System Admin Portal',
    hint: 'Password: admin123 · backend config, tailors & Paystack',
    isAdmin: true,
  },
];

interface DemoAccountsSectionProps {
  mode: 'signIn' | 'prefill';
  onPrefill?: (email: string, password: string) => void;
  marginTop?: number;
}

export function DemoAccountsSection({ mode, onPrefill, marginTop = spacing.xl }: DemoAccountsSectionProps) {
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const [signingKey, setSigningKey] = useState<string | null>(null);
  const [signInError, setSignInError] = useState<string | null>(null);

  async function handlePress(account: DemoItem) {
    if (mode === 'prefill') {
      onPrefill?.(account.email, account.password);
      return;
    }

    setSignInError(null);
    setSigningKey(account.key);
    try {
      sessionStorage.removeItem('dioks.promo.sessionDismissed');
      const session = await signIn(account.email, account.password);
      if (session.isAdmin) {
        navigate('/admin', { replace: true });
      } else if (session.role === 'marketer') {
        navigate('/marketer', { replace: true });
      } else {
        navigate(session.hasProfile ? '/home' : '/onboarding/welcome', { replace: true });
      }
    } catch (e) {
      setSignInError(e instanceof Error ? e.message : 'Unable to sign in to demo account.');
    } finally {
      setSigningKey(null);
    }
  }

  return (
    <Card style={{ marginTop, backgroundColor: colors.surfaceMuted, gap: spacing.xs }}>
      <AppText variant="label">Test &amp; demo accounts</AppText>
      <AppText variant="caption" color={colors.inkMuted}>
        {mode === 'signIn'
          ? `Tap any role to log in immediately and test it. Standard password: ${DEMO_PASSWORD}`
          : `Tap to fill. Password: ${DEMO_PASSWORD} (Admin: admin123)`}
      </AppText>

      {signInError ? (
        <AppText variant="caption" color={colors.danger}>
          {signInError}
        </AppText>
      ) : null}

      <div style={{ display: 'flex', flexDirection: 'column', marginTop: spacing.sm, gap: spacing.xs }}>
        {ALL_ACCOUNTS.map((account) => {
          const isLoading = signingKey === account.key;
          const isAdmin = Boolean(account.isAdmin);
          return (
            <button
              key={account.key}
              type="button"
              disabled={signingKey !== null}
              className="dioks-row-btn"
              aria-label={
                isAdmin
                  ? 'Use the System Admin account'
                  : mode === 'signIn'
                    ? `Log in as ${account.label}`
                    : `Use the ${account.label} demo account`
              }
              onClick={() => void handlePress(account)}
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: spacing.sm,
                paddingTop: spacing.sm,
                paddingBottom: spacing.sm,
                paddingLeft: spacing.md,
                paddingRight: spacing.md,
                borderRadius: radius.sm,
                backgroundColor: isAdmin ? colors.primaryTint : colors.surface,
                minHeight: 52,
                border: `1px solid ${isAdmin ? colors.primarySoft : colors.border}`,
                cursor: signingKey !== null ? 'wait' : 'pointer',
                textAlign: 'left',
                opacity: signingKey !== null && !isLoading ? 0.65 : 1,
              }}
            >
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1 }}>
                <AppText variant="label" color={isAdmin ? colors.primaryDeep : colors.ink} numberOfLines={1}>
                  {account.label}
                </AppText>
                <AppText variant="caption" color={colors.inkMuted} numberOfLines={2}>
                  {account.email} · {account.hint}
                </AppText>
              </div>
              <AppText
                variant="caption"
                color={isAdmin ? colors.primaryDeep : colors.primary}
                weight="semiBold"
                style={{ flexShrink: 0, whiteSpace: 'nowrap' }}
              >
                {isLoading ? 'Opening…' : mode === 'signIn' ? 'Log in' : 'Use'}
              </AppText>
            </button>
          );
        })}
      </div>
    </Card>
  );
}
