import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { TextField } from '@/components/ui/TextField';
import { useAuth } from '@/features/auth/AuthProvider';
import {
  hasErrors,
  passwordStrength,
  validateSignUp,
  type FieldErrors,
  type SignUpValues,
} from '@/features/auth/validation';
import { goBack } from '@/lib/navigation';
import { alpha, colors, radius, spacing } from '@/theme';

const EMPTY: SignUpValues = {
  fullName: '',
  email: '',
  password: '',
  confirmPassword: '',
  referralCode: '',
  acceptedTerms: false,
};

const STRENGTH_COLOR = {
  weak: colors.danger,
  fair: colors.warning,
  good: colors.info,
  strong: colors.success,
} as const;

export function RegisterPage() {
  const navigate = useNavigate();
  const { signUp, busy, error, clearError } = useAuth();
  const [values, setValues] = useState<SignUpValues>(EMPTY);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitted, setSubmitted] = useState(false);

  function setField<K extends keyof SignUpValues>(key: K, value: SignUpValues[K]) {
    const next = { ...values, [key]: value };
    setValues(next);
    if (submitted) setErrors(validateSignUp(next));
    if (error) clearError();
  }

  const strength = passwordStrength(values.password);

  async function submit() {
    setSubmitted(true);
    const nextErrors = validateSignUp(values);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;

    try {
      await signUp({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        password: values.password,
        referralCode: values.referralCode.trim() || undefined,
        acceptedTerms: values.acceptedTerms,
      });
      navigate('/onboarding/welcome', { replace: true });
    } catch {
      // Provider surfaces repository copy.
    }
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

      <div style={{ display: 'flex', flexDirection: 'column', marginTop: spacing.xl, gap: spacing.xs }}>
        <AppText variant="h1">Create your account</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          Free for 14 days. No card needed.
        </AppText>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', marginTop: spacing.xxl, gap: spacing.lg }}>
        <TextField
          label="Full name"
          value={values.fullName}
          onChangeText={(text) => setField('fullName', text)}
          placeholder="Adaeze Okafor"
          autoComplete="name"
          error={errors.fullName}
        />

        <TextField
          label="Email"
          value={values.email}
          onChangeText={(text) => setField('email', text)}
          placeholder="you@example.com"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          error={errors.email}
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
          <TextField
            label="Password"
            value={values.password}
            onChangeText={(text) => setField('password', text)}
            placeholder="At least 8 characters"
            secureTextEntry={!showPassword}
            autoComplete="new-password"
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
          {values.password.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <div style={{ display: 'flex', flexDirection: 'row', gap: spacing.xs, flex: 1 }}>
                {[0, 1, 2, 3].map((index) => (
                  <div
                    key={index}
                    style={{
                      flex: 1,
                      height: 4,
                      borderRadius: radius.full,
                      backgroundColor:
                        index < strength.score ? STRENGTH_COLOR[strength.level] : colors.surfaceMuted,
                    }}
                  />
                ))}
              </div>
              <AppText variant="caption" color={STRENGTH_COLOR[strength.level]}>
                {strength.label}
              </AppText>
            </div>
          ) : null}
        </div>

        <TextField
          label="Confirm password"
          value={values.confirmPassword}
          onChangeText={(text) => setField('confirmPassword', text)}
          placeholder="Type it again"
          secureTextEntry={!showConfirm}
          autoComplete="new-password"
          error={errors.confirmPassword}
          rightSlot={
            <button
              type="button"
              aria-label={showConfirm ? 'Hide confirmation password' : 'Show confirmation password'}
              onClick={() => setShowConfirm((value) => !value)}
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
                {showConfirm ? 'Hide' : 'Show'}
              </AppText>
            </button>
          }
        />

        <TextField
          label="Referral code (optional)"
          value={values.referralCode}
          onChangeText={(text) => setField('referralCode', text.toUpperCase())}
          placeholder="DIOKS-AB12"
          autoCapitalize="characters"
          error={errors.referralCode}
          helper="A friend’s code earns them credit when you subscribe."
        />

        <Checkbox
          checked={values.acceptedTerms}
          onChange={(next) => setField('acceptedTerms', next)}
          label="I agree to the Terms of Service and Privacy Policy, and to DIOKS processing my customers’ measurements securely."
          error={errors.acceptedTerms}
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

        <Button label="Create account" onPress={() => void submit()} loading={busy} />

        <button
          type="button"
          onClick={() => navigate('/login', { replace: true })}
          style={{ background: 'none', border: 'none', cursor: 'pointer', alignSelf: 'center' }}
        >
          <AppText variant="label" color={colors.primary} center>
            I already have an account
          </AppText>
        </button>
      </div>
    </Screen>
  );
}
