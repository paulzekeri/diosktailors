import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { imageErrorCopy, pickImage } from '@/lib/image';
import { formatPhoneDisplay, toE164 } from '@/lib/phone';
import { colors, radius, spacing } from '@/theme';

import { validateBusinessForm, type BusinessFormValues, type ValidBusinessForm } from './validation';

type Props = {
  initial: BusinessFormValues;
  submitLabel: string;
  busy?: boolean;
  onSubmit: (values: ValidBusinessForm) => void;
  /** Rendered under the submit button — the onboarding "Back" link, a cancel, etc. */
  footer?: ReactNode;
};

/**
 * The business profile fields, shared by onboarding (screen 10) and
 * Settings → Business profile (screen 33). The logo picker, the "extra details"
 * drawer and the validation all live here so the two screens cannot drift.
 */
export function BusinessProfileForm({ initial, submitLabel, busy = false, onSubmit, footer }: Props) {
  const [businessName, setBusinessName] = useState(initial.businessName);
  const [whatsapp, setWhatsapp] = useState(initial.whatsapp);
  const [phone, setPhone] = useState(initial.phone ?? '');
  const [email, setEmail] = useState(initial.email ?? '');
  const [logoUrl, setLogoUrl] = useState<string | undefined>(initial.logoUrl);

  const [showMore, setShowMore] = useState(false);
  const [address, setAddress] = useState(initial.address ?? '');
  const [instagram, setInstagram] = useState(initial.instagram ?? '');
  const [facebook, setFacebook] = useState(initial.facebook ?? '');
  const [tiktok, setTiktok] = useState(initial.tiktok ?? '');
  const [registrationInfo, setRegistrationInfo] = useState(initial.registrationInfo ?? '');

  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [imageBusy, setImageBusy] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);

  const whatsappE164 = toE164(whatsapp);

  async function chooseLogo() {
    setImageError(null);
    setImageBusy(true);
    try {
      const picked = await pickImage({ maxWidth: 512, aspect: [1, 1] });
      if (picked) setLogoUrl(picked.uri);
    } catch (caught) {
      setImageError(
        caught instanceof Error && caught.message === 'permission_denied'
          ? imageErrorCopy.permission_denied
          : imageErrorCopy.unknown,
      );
    } finally {
      setImageBusy(false);
    }
  }

  function submit() {
    const result = validateBusinessForm({
      businessName,
      whatsapp,
      phone,
      email,
      logoUrl,
      address,
      instagram,
      facebook,
      tiktok,
      registrationInfo,
    });

    if (!result.success) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    onSubmit(result.data);
  }

  return (
    <View style={styles.form}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={logoUrl ? 'Change business logo' : 'Add business logo'}
        onPress={chooseLogo}
        style={styles.logoRow}
      >
        <View style={styles.logoBox}>
          {logoUrl ? (
            <Image source={{ uri: logoUrl }} style={styles.logoImage} contentFit="cover" />
          ) : (
            <AppText variant="caption" color={colors.inkSubtle} center>
              Add{'\n'}logo
            </AppText>
          )}
          {imageBusy ? (
            <View style={styles.logoOverlay}>
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : null}
        </View>
        <View style={styles.logoCopy}>
          <AppText variant="label">{logoUrl ? 'Change logo' : 'Business logo'}</AppText>
          <AppText variant="caption" color={colors.inkMuted}>
            Square image, compressed automatically. Optional.
          </AppText>
          {logoUrl ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Remove business logo"
              onPress={() => setLogoUrl(undefined)}
            >
              <AppText variant="caption" color={colors.danger}>
                Remove
              </AppText>
            </Pressable>
          ) : null}
        </View>
      </Pressable>

      {imageError ? (
        <View style={styles.errorBanner}>
          <AppText variant="caption" color={colors.danger}>
            {imageError}
          </AppText>
        </View>
      ) : null}

      <TextField
        label="Business or brand name"
        value={businessName}
        onChangeText={(text) => {
          setBusinessName(text);
          if (errors.businessName) setErrors({ ...errors, businessName: undefined });
        }}
        placeholder="Adaeze Couture"
        autoComplete="organization"
        error={errors.businessName}
        maxLength={60}
      />

      <TextField
        label="WhatsApp number"
        value={whatsapp}
        onChangeText={(text) => {
          setWhatsapp(text);
          if (errors.whatsapp) setErrors({ ...errors, whatsapp: undefined });
        }}
        placeholder="0803 123 4567"
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        error={errors.whatsapp}
        helper={
          whatsappE164
            ? `Saved as ${formatPhoneDisplay(whatsappE164)}`
            : 'The number your customers message you on.'
        }
      />

      <TextField
        label="Phone number (optional)"
        value={phone}
        onChangeText={(text) => {
          setPhone(text);
          if (errors.phone) setErrors({ ...errors, phone: undefined });
        }}
        placeholder="0803 123 4567"
        keyboardType="phone-pad"
        error={errors.phone}
      />

      <TextField
        label="Email (optional)"
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          if (errors.email) setErrors({ ...errors, email: undefined });
        }}
        placeholder="you@example.com"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        error={errors.email}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: showMore }}
        accessibilityLabel={showMore ? 'Hide extra details' : 'Add extra details'}
        onPress={() => setShowMore((value) => !value)}
      >
        <AppText variant="label" color={colors.primary}>
          {showMore ? '− Hide extra details' : '+ Add extra details (optional)'}
        </AppText>
      </Pressable>

      {showMore ? (
        <View style={styles.moreBlock}>
          <TextField
            label="Business address"
            value={address}
            onChangeText={setAddress}
            placeholder="Lekki Phase 1, Lagos"
            error={errors.address}
          />
          <TextField
            label="Instagram"
            value={instagram}
            onChangeText={setInstagram}
            placeholder="@yourbrand"
            autoCapitalize="none"
            error={errors.instagram}
          />
          <TextField
            label="Facebook"
            value={facebook}
            onChangeText={setFacebook}
            placeholder="Your page name"
            autoCapitalize="none"
            error={errors.facebook}
          />
          <TextField
            label="TikTok"
            value={tiktok}
            onChangeText={setTiktok}
            placeholder="@yourbrand"
            autoCapitalize="none"
            error={errors.tiktok}
          />
          <TextField
            label="Business registration (optional)"
            value={registrationInfo}
            onChangeText={setRegistrationInfo}
            placeholder="RC number, if registered"
            helper="Registered and unregistered businesses are both welcome."
            error={errors.registrationInfo}
          />
        </View>
      ) : null}

      <View style={styles.actions}>
        <Button label={submitLabel} onPress={submit} loading={busy} />
        {footer}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 72 },
  logoBox: {
    width: 72,
    height: 72,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImage: { width: 72, height: 72 },
  logoOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(251,249,246,0.7)',
  },
  logoCopy: { flex: 1, gap: spacing.xxs },
  errorBanner: { backgroundColor: colors.dangerSoft, borderRadius: radius.sm, padding: spacing.md },
  moreBlock: { gap: spacing.lg },
  actions: { gap: spacing.md, marginTop: spacing.sm },
});
