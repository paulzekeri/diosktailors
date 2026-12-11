import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { LocationPicker } from '@/components/ui/LocationPicker';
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
import { toE164 } from '@/lib/phone';
import { alpha, colors, radius, spacing } from '@/theme';

const EMPTY: SignUpValues = {
  role: 'tailor',
  fullName: '',
  email: '',
  phoneNumber: '',
  country: 'Nigeria',
  state: 'Lagos',
  town: '',
  password: '',
  confirmPassword: '',
  referralCode: 'DIOKS-ADMIN',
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
  const isMarketer = values.role === 'marketer';

  async function submit() {
    setSubmitted(true);
    const nextErrors = validateSignUp(values);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;

    try {
      const normalizedPhone = values.phoneNumber.trim()
        ? toE164(values.phoneNumber.trim()) ?? values.phoneNumber.trim()
        : undefined;

      const nextSession = await signUp({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        password: values.password,
        role: values.role,
        phoneNumber: normalizedPhone,
        country: values.country.trim(),
        state: values.state.trim(),
        town: values.town.trim(),
        referralCode:
          values.role === 'tailor'
            ? values.referralCode.trim().toUpperCase() || 'DIOKS-ADMIN'
            : undefined,
        acceptedTerms: values.acceptedTerms,
      });

      if (nextSession.role === 'marketer') {
        navigate('/marketer', { replace: true });
      } else {
        navigate('/onboarding/welcome', { replace: true });
      }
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

      <div style={{ display: 'flex', flexDirection: 'column', marginTop: spacing.lg, gap: spacing.xs }}>
        <AppText variant="h1">Create your account</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          {isMarketer
            ? 'Get your unique referral code, invite tailoring studios, and earn DOIK POINT.'
            : '14-day free trial. Annual plans from ₦3,000/yr.'}
        </AppText>
      </div>

      {/* Role Selector: Tailor or Marketer */}
      <div
        role="radiogroup"
        aria-label="Account type"
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: spacing.sm,
          marginTop: spacing.lg,
        }}
      >
        {(
          [
            {
              key: 'tailor',
              title: 'I am a Tailor',
              desc: 'Manage customers, measurements & jobs',
            },
            {
              key: 'marketer',
              title: 'I am a Marketer',
              desc: 'Refer tailors & earn DOIK POINT payouts',
            },
          ] as const
        ).map((option) => {
          const active = values.role === option.key;
          return (
            <button
              key={option.key}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setField('role', option.key)}
              style={{
                padding: spacing.md,
                borderRadius: radius.md,
                border: `${active ? 2 : 1}px solid ${active ? colors.primary : colors.border}`,
                backgroundColor: active ? colors.primaryTint : colors.surface,
                textAlign: 'left',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
                minHeight: 64,
              }}
            >
              <AppText variant="label" weight="semiBold" color={active ? colors.primaryDeep : colors.ink}>
                {option.title}
              </AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                {option.desc}
              </AppText>
            </button>
          );
        })}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', marginTop: spacing.xl, gap: spacing.lg }}>
        <TextField
          label="Full name"
          value={values.fullName}
          onChangeText={(text) => setField('fullName', text)}
          placeholder={isMarketer ? 'Amaka Nwosu' : 'Adaeze Okafor'}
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

        <TextField
          label={isMarketer ? 'WhatsApp / Phone number' : 'WhatsApp / Phone number (optional)'}
          value={values.phoneNumber}
          onChangeText={(text) => setField('phoneNumber', text)}
          placeholder="0803 123 4567"
          keyboardType="phone-pad"
          error={errors.phoneNumber}
        />

        <LocationPicker
          country={values.country}
          state={values.state}
          town={values.town}
          onChangeCountry={(c) => setField('country', c)}
          onChangeState={(s) => setField('state', s)}
          onChangeTown={(t) => setField('town', t)}
          countryError={errors.country}
          stateError={errors.state}
          townError={errors.town}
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

        {!isMarketer ? (
          <TextField
            label="Referral code (from Marketer or Tailor)"
            value={values.referralCode}
            onChangeText={(text) => setField('referralCode', text.toUpperCase())}
            placeholder="DIOKS-ADMIN"
            autoCapitalize="characters"
            error={errors.referralCode}
            helper="Defaults to DIOKS-ADMIN if left blank."
          />
        ) : null}

        <Checkbox
          checked={values.acceptedTerms}
          onChange={(next) => setField('acceptedTerms', next)}
          label={
            isMarketer
              ? 'I agree to the DIOKS Marketer Terms and Privacy Policy.'
              : 'I agree to the Terms of Service and Privacy Policy, and to DIOKS processing my customers’ measurements securely.'
          }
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

        <Button
          label={isMarketer ? 'Create marketer account' : 'Create tailor account'}
          onPress={() => void submit()}
          loading={busy}
        />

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
