import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { TextField } from '@/components/ui/TextField';
import { repo, repositoryErrorCopy, toRepositoryError } from '@/data';
import { validatePassword } from '@/features/auth/validation';
import { alpha, colors, radius, spacing } from '@/theme';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const passwordError = validatePassword(password);
  const confirmError = password !== confirm ? 'Passwords do not match' : undefined;
  const invalidLink = !token || token.length < 6;

  async function submit() {
    if (passwordError || confirmError || invalidLink) return;
    setBusy(true);
    setError(null);
    try {
      await repo.auth.resetPassword(String(token), password);
      setDone(true);
    } catch (caught) {
      setError(repositoryErrorCopy[toRepositoryError(caught).code]);
    } finally {
      setBusy(false);
    }
  }

  if (invalidLink) {
    return (
      <Screen contentStyle={{ paddingTop: spacing.xxxl }} ambience="hero">
        <Card style={{ gap: spacing.sm, marginBottom: spacing.xxl }}>
          <AppText variant="h2">This link has expired</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            Reset links are valid for 30 minutes. Request a new one to continue.
          </AppText>
        </Card>
        <Button label="Request a new link" onPress={() => navigate('/forgot-password', { replace: true })} />
      </Screen>
    );
  }

  if (done) {
    return (
      <Screen contentStyle={{ paddingTop: spacing.xxxl }} ambience="hero">
        <Card style={{ gap: spacing.sm, marginBottom: spacing.xxl }}>
          <AppText variant="h2">Password updated</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            You can now sign in with your new password. Your records are untouched.
          </AppText>
        </Card>
        <Button label="Sign in" onPress={() => navigate('/login', { replace: true })} />
      </Screen>
    );
  }

  return (
    <Screen contentStyle={{ paddingTop: spacing.xxxl }} ambience="hero">
      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
        <AppText variant="h1">Choose a new password</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          Use at least 8 characters. A phrase you will remember beats a short random one.
        </AppText>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', marginTop: spacing.xxl, gap: spacing.lg }}>
        <TextField
          label="New password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="new-password"
          error={password.length > 0 ? passwordError : undefined}
        />
        <TextField
          label="Confirm new password"
          value={confirm}
          onChangeText={setConfirm}
          secureTextEntry
          autoComplete="new-password"
          error={confirm.length > 0 ? confirmError : undefined}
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

        <Button label="Update password" onPress={() => void submit()} loading={busy} />
      </div>
    </Screen>
  );
}
