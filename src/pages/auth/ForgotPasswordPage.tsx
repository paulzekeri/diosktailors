import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { TextField } from '@/components/ui/TextField';
import { useAuth } from '@/features/auth/AuthProvider';
import { validateEmail } from '@/features/auth/validation';
import { goBack } from '@/lib/navigation';
import { alpha, colors, radius, spacing } from '@/theme';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { requestReset, busy, error, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [sent, setSent] = useState(false);

  async function submit() {
    const nextError = validateEmail(email);
    setFieldError(nextError);
    if (nextError) return;

    try {
      await requestReset(email.trim());
      setSent(true);
    } catch {
      // Provider shows the message.
    }
  }

  if (sent) {
    return (
      <Screen contentStyle={{ paddingTop: spacing.lg }} ambience="hero">
        <Card elevated style={{ marginTop: spacing.xxxl, gap: spacing.sm }}>
          <AppText variant="h2">Check your inbox</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            If an account exists for {email.trim()}, we have sent a reset link. It expires in 30 minutes.
          </AppText>
          <AppText variant="caption" color={colors.inkSubtle}>
            Nothing yet? Check spam, or try again in a minute.
          </AppText>
        </Card>

        <div style={{ display: 'flex', flexDirection: 'column', marginTop: spacing.xxl, gap: spacing.sm }}>
          <Button label="Back to sign in" onPress={() => navigate('/login', { replace: true })} />
          <Button
            label="Use a different email"
            variant="ghost"
            onPress={() => {
              setSent(false);
              setEmail('');
            }}
          />
        </div>
      </Screen>
    );
  }

  return (
    <Screen contentStyle={{ paddingTop: spacing.lg }} ambience="hero">
      <button
        type="button"
        onClick={() => goBack(navigate, '/login')}
        style={{
          paddingTop: spacing.sm,
          paddingBottom: spacing.sm,
          alignSelf: 'flex-start',
          background: 'none',
          border: 'none',
          paddingLeft: 0,
          paddingRight: 0,
          cursor: 'pointer',
        }}
      >
        <AppText variant="label" color={colors.primary}>
          ← Back
        </AppText>
      </button>

      <div style={{ display: 'flex', flexDirection: 'column', marginTop: spacing.xl, gap: spacing.sm }}>
        <AppText variant="h1">Reset your password</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          Enter the email you signed up with and we will send a reset link.
        </AppText>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', marginTop: spacing.xxl, gap: spacing.lg }}>
        <TextField
          label="Email"
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            if (fieldError) setFieldError(undefined);
            if (error) clearError();
          }}
          placeholder="you@example.com"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          error={fieldError}
          onSubmitEditing={() => void submit()}
        />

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

        <Button label="Send reset link" onPress={() => void submit()} loading={busy} />
      </div>
    </Screen>
  );
}
