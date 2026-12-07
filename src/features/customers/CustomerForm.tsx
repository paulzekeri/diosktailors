import { useState, type ReactNode } from 'react';

import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { MonthDayField } from '@/components/ui/MonthDayField';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { Wash } from '@/components/ui/Wash';
import type { Gender } from '@/data';
import {
  EMPTY_CUSTOMER_FORM,
  findDuplicatePhone,
  validateCustomerForm,
  type CustomerFormValues,
  type ValidCustomerForm,
} from '@/features/customers/validation';
import { useCustomers } from '@/features/customers/queries';
import { pickImage } from '@/lib/image';
import type { FieldErrors } from '@/lib/forms';
import { toE164 } from '@/lib/phone';
import { colors, layout, radius, spacing } from '@/theme';

const GENDERS: ReadonlyArray<{ value: Gender; label: string }> = [
  { value: 'female', label: 'Woman' },
  { value: 'male', label: 'Man' },
  { value: 'other', label: 'Other' },
];

const imageErrorCopy = {
  permission_denied: 'DIOKS needs access to your photos to add an image. You can enable it in your device settings.',
  unknown: 'That image could not be added. Please try another one.',
} as const;

type Props = {
  title: string;
  subtitle: string;
  submitLabel: string;
  initialValues?: CustomerFormValues;
  busy?: boolean;
  /** Edit screen: ignore this customer in the duplicate-phone warning. */
  excludeCustomerId?: string;
  onSubmit: (values: ValidCustomerForm) => void;
  onClose: () => void;
  /** Rendered after the fields and before the sticky footer (delete zone). */
  children?: ReactNode;
};

/**
 * The customer form shared by "new customer" and "edit customer".
 */
export function CustomerForm({
  title,
  subtitle,
  submitLabel,
  initialValues = EMPTY_CUSTOMER_FORM,
  busy = false,
  excludeCustomerId,
  onSubmit,
  onClose,
  children,
}: Props) {
  const toast = useToast();

  const [values, setValues] = useState<CustomerFormValues>(initialValues);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [photoBusy, setPhotoBusy] = useState(false);

  const customers = useCustomers('');
  const duplicate = findDuplicatePhone(
    (customers.data ?? []).filter((customer) => customer.id !== excludeCustomerId),
    values.phone,
  );
  const preview = toE164(values.phone);

  function setField<K extends keyof CustomerFormValues>(key: K, value: CustomerFormValues[K]) {
    setValues((previous) => ({ ...previous, [key]: value }));
    if (errors[key]) setErrors((previous) => ({ ...previous, [key]: undefined }));
  }

  function validateField(key: keyof CustomerFormValues) {
    const result = validateCustomerForm(values);
    setErrors((previous) => ({ ...previous, [key]: result.success ? undefined : result.errors[key] }));
  }

  async function addPhoto() {
    try {
      setPhotoBusy(true);
      const picked = await pickImage({ maxWidth: 512 });
      if (picked) setField('photoUrl', picked.uri);
    } catch (caught) {
      const code = caught instanceof Error && caught.message === 'permission_denied' ? 'permission_denied' : 'unknown';
      toast.show({ message: imageErrorCopy[code], tone: 'danger', duration: 6000 });
    } finally {
      setPhotoBusy(false);
    }
  }

  function submit() {
    const result = validateCustomerForm(values);
    if (!result.success) {
      setErrors(result.errors);
      return;
    }
    onSubmit(result.data);
  }

  return (
    <div
      style={{
        position: 'relative',
        flex: 1,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: colors.canvas,
        overflow: 'hidden',
      }}
    >
      <Wash variant="screen" />
      <div
        className="no-scrollbar"
        style={{
          position: 'relative',
          flex: 1,
          overflowY: 'auto',
          paddingTop: spacing.lg,
          paddingLeft: layout.gutter,
          paddingRight: layout.gutter,
          paddingBottom: spacing.xxl,
          display: 'flex',
          flexDirection: 'column',
          gap: spacing.lg,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
            <AppText variant="h1">{title}</AppText>
            <AppText variant="body" color={colors.inkMuted}>
              {subtitle}
            </AppText>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            style={{
              minHeight: layout.touchTarget,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              paddingLeft: spacing.sm,
              paddingRight: spacing.sm,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            <AppText variant="label" weight="semiBold" color={colors.inkMuted}>
              Close
            </AppText>
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
          <Avatar name={values.fullName || 'New customer'} uri={values.photoUrl || undefined} size="xl" />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: spacing.sm, alignItems: 'flex-start' }}>
            <Button
              label={values.photoUrl ? 'Change photo' : 'Add photo'}
              variant="secondary"
              loading={photoBusy}
              fullWidth={false}
              onPress={() => void addPhoto()}
            />
            <AppText variant="caption" color={colors.inkSubtle}>
              Optional · compressed to 512px before saving
            </AppText>
          </div>
        </div>

        <TextField
          label="Full name"
          value={values.fullName}
          onChangeText={(text) => setField('fullName', text)}
          onBlur={() => validateField('fullName')}
          error={errors.fullName}
          placeholder="Bola Adeyemi"
          autoCapitalize="words"
          autoComplete="name"
        />

        <TextField
          label="Phone number"
          value={values.phone}
          onChangeText={(text) => setField('phone', text)}
          onBlur={() => validateField('phone')}
          error={errors.phone}
          helper={preview ? `Saves as ${preview}` : 'e.g. 0803 123 4567'}
          placeholder="0803 123 4567"
          keyboardType="phone-pad"
          inputMode="tel"
          autoComplete="tel"
        />

        {duplicate ? (
          <AppText variant="caption" color={colors.warning} aria-live="polite">
            {duplicate.fullName} already uses this number. You can still save — open their profile instead if this is a
            duplicate.
          </AppText>
        ) : null}

        <TextField
          label="WhatsApp number"
          value={values.whatsapp ?? ''}
          onChangeText={(text) => setField('whatsapp', text)}
          onBlur={() => validateField('whatsapp')}
          error={errors.whatsapp}
          helper="Leave empty if it is the same as the phone number"
          placeholder="0803 123 4567"
          keyboardType="phone-pad"
          inputMode="tel"
        />

        <TextField
          label="Email"
          value={values.email ?? ''}
          onChangeText={(text) => setField('email', text)}
          onBlur={() => validateField('email')}
          error={errors.email}
          placeholder="bola@example.com"
          keyboardType="email-address"
          inputMode="email"
          autoCapitalize="none"
          autoComplete="email"
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs + 2 }}>
          <AppText variant="label" color={colors.inkMuted}>
            Gender
          </AppText>
          <div style={{ display: 'flex', flexDirection: 'row', gap: spacing.sm }}>
            {GENDERS.map((option) => {
              const active = values.gender === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={option.label}
                  onClick={() => setField('gender', active ? undefined : option.value)}
                  style={{
                    flex: 1,
                    minHeight: layout.touchTarget,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: `1px solid ${active ? colors.primary : colors.borderStrong}`,
                    borderRadius: radius.sm,
                    backgroundColor: active ? colors.primaryTint : colors.surfaceWell,
                    cursor: 'pointer',
                  }}
                >
                  <AppText
                    variant="label"
                    weight={active ? 'semiBold' : 'medium'}
                    color={active ? colors.primary : colors.inkMuted}
                  >
                    {option.label}
                  </AppText>
                </button>
              );
            })}
          </div>
        </div>

        <MonthDayField
          label="Birthday"
          value={values.birthday ?? ''}
          onChange={(next) => setField('birthday', next)}
          error={errors.birthday}
          helper="Optional · used for birthday reminders"
        />

        <MonthDayField
          label="Anniversary"
          value={values.anniversary ?? ''}
          onChange={(next) => setField('anniversary', next)}
          error={errors.anniversary}
          helper="Optional · used for anniversary reminders"
        />

        <TextField
          label="Notes"
          value={values.notes}
          onChangeText={(text) => setField('notes', text)}
          onBlur={() => validateField('notes')}
          error={errors.notes}
          placeholder="Style preferences, fabric notes, anything worth remembering"
          multiline
          numberOfLines={4}
        />

        {children}
      </div>

      <div
        style={{
          position: 'relative',
          paddingLeft: layout.gutter,
          paddingRight: layout.gutter,
          paddingTop: spacing.md,
          paddingBottom: `calc(${spacing.lg}px + env(safe-area-inset-bottom, 0px))`,
          backgroundColor: colors.canvasDeep,
          borderTop: `1px solid ${colors.hairline}`,
        }}
      >
        <Button label={submitLabel} loading={busy} onPress={submit} />
      </div>
    </div>
  );
}
