import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { BrandMark } from '@/components/ui/BrandMark';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { TextField } from '@/components/ui/TextField';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '@/data';
import { useAuth } from '@/features/auth/AuthProvider';
import { hasErrors, validateSignIn, type FieldErrors } from '@/features/auth/validation';
import { goBack } from '@/lib/navigation';
import { alpha, colors, layout, radius, spacing } from '@/theme';

export function LoginPage() {
  const navigate = useNavigate();
  const { signIn, busy, error, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  async function submit() {
    const nextErrors = validateSignIn({ email, password });
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;

    try {
      const session = await signIn(email.trim(), password);
      navigate(session.hasProfile ? '/home' : '/onboarding/welcome', { replace: true });
    } catch {
      // Provider surfaces the message.
    }
  }

  function fillDemo(demoEmail: string) {
    setEmail(demoEmail);
    setPassword(DEMO_PASSWORD);
    setErrors({});
    if (error) clearError();
  }

  return (
    <Screen contentStyle={{ paddingTop: spacing.lg }} ambience="hero">
      <button
        type="button"
        aria-label="Back"
        onClick={() => goBack(navigate, '/about')}
        style={{
          minHeight: layout.touchTarget,
          display: 'inline-flex',
          alignItems: 'center',
          alignSelf: 'flex-start',
          background: 'none',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
        }}
      >
        <AppText variant="label" weight="semiBold" color={colors.primary}>
          ← Back
        </AppText>
      </button>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          marginTop: spacing.lg,
          gap: spacing.xs,
        }}
      >
        <BrandMark size={56} />
        <AppText variant="h1" center style={{ marginTop: spacing.md }}>
          Welcome back
        </AppText>
        <AppText variant="body" color={colors.inkMuted} center style={{ maxWidth: 300 }}>
          Sign in to reach your customers, measurements and jobs.
        </AppText>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', marginTop: spacing.xxl, gap: spacing.lg }}>
        <TextField
          label="Email"
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            if (errors.email) setErrors({ ...errors, email: undefined });
            if (error) clearError();
          }}
          placeholder="you@example.com"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          error={errors.email}
        />

        <TextField
          label="Password"
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            if (errors.password) setErrors({ ...errors, password: undefined });
            if (error) clearError();
          }}
          placeholder="Your password"
          secureTextEntry={!showPassword}
          autoComplete="current-password"
          onSubmitEditing={() => void submit()}
          error={errors.password}
          rightSlot={
            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((value) => !value)}
              style={{
                minHeight: 44,
                minWidth: 44,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
              }}
            >
              <AppText variant="caption" color={colors.primary} weight="semiBold">
                {showPassword ? 'Hide' : 'Show'}
              </AppText>
            </button>
          }
        />

        <button
          type="button"
          onClick={() => navigate('/forgot-password')}
          style={{
            alignSelf: 'flex-start',
            background: 'none',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
          }}
        >
          <AppText variant="label" color={colors.primary}>
            Forgot password?
          </AppText>
        </button>

        {error ? (
          <div
            style={{
              backgroundColor: colors.dangerSoft,
              borderRadius: radius.sm,
              border: `1px solid ${alpha(colors.danger, 0.16)}`,
              padding: spacing.md,
            }}
          >
            <AppText variant="caption" color={colors.danger} aria-live="polite">
              {error}
            </AppText>
          </div>
        ) : null}

        <Button label="Sign in" onPress={() => void submit()} loading={busy} />
      </div>

      <Card style={{ marginTop: spacing.xxl, backgroundColor: colors.surfaceMuted, gap: spacing.xs }}>
        <AppText variant="label">Demo accounts</AppText>
        <AppText variant="caption" color={colors.inkMuted}>
          Tap to fill. Password: {DEMO_PASSWORD}
        </AppText>
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: spacing.sm, gap: spacing.xs }}>
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.key}
              type="button"
              className="dioks-row-btn"
              aria-label={`Use the ${account.label} demo account`}
              onClick={() => fillDemo(account.email)}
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
                backgroundColor: colors.surface,
                minHeight: 52,
                border: `1px solid ${colors.border}`,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
                <AppText variant="label">{account.label}</AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  {account.email} · {account.hint}
                </AppText>
              </div>
              <AppText variant="caption" color={colors.primary} weight="semiBold">
                Use
              </AppText>
            </button>
          ))}
        </div>
      </Card>

      <div style={{ marginTop: spacing.xxl, marginBottom: spacing.lg, display: 'flex', justifyContent: 'center' }}>
        <button
          type="button"
          onClick={() => navigate('/register', { replace: true })}
          style={{ background: 'none', border: 'none', cursor: 'pointer' }}
        >
          <AppText variant="label" color={colors.primary} center>
            New to DIOKS? Create an account
          </AppText>
        </button>
      </div>
    </Screen>
  );
}
