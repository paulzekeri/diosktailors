import { useState, type ReactNode } from 'react';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { LocationPicker } from '@/components/ui/LocationPicker';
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
 * The business profile fields, shared by onboarding and Settings → Business profile.
 */
export function BusinessProfileForm({ initial, submitLabel, busy = false, onSubmit, footer }: Props) {
  const [businessName, setBusinessName] = useState(initial.businessName);
  const [whatsapp, setWhatsapp] = useState(initial.whatsapp);
  const [phone, setPhone] = useState(initial.phone ?? '');
  const [email, setEmail] = useState(initial.email ?? '');
  const [logoUrl, setLogoUrl] = useState<string | undefined>(initial.logoUrl);

  const [showMore, setShowMore] = useState(false);
  const [address, setAddress] = useState(initial.address ?? '');
  const [country, setCountry] = useState(initial.country ?? 'Nigeria');
  const [state, setState] = useState(initial.state ?? 'Lagos');
  const [town, setTown] = useState(initial.town ?? '');
  const [instagram, setInstagram] = useState(initial.instagram ?? '');
  const [facebook, setFacebook] = useState(initial.facebook ?? '');
  const [tiktok, setTiktok] = useState(initial.tiktok ?? '');
  const [registrationInfo, setRegistrationInfo] = useState(initial.registrationInfo ?? '');
  const [discoverableInDirectory, setDiscoverableInDirectory] = useState(
    initial.discoverableInDirectory ?? false,
  );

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
      country,
      state,
      town,
      instagram,
      facebook,
      tiktok,
      registrationInfo,
      discoverableInDirectory,
    });

    if (!result.success) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    onSubmit(result.data);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.lg }}>
      <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 72 }}>
        <button
          type="button"
          aria-label={logoUrl ? 'Change business logo' : 'Add business logo'}
          onClick={() => void chooseLogo()}
          style={{
            position: 'relative',
            width: 72,
            height: 72,
            borderRadius: radius.md,
            backgroundColor: colors.surfaceMuted,
            border: `1px solid ${colors.border}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            cursor: 'pointer',
            padding: 0,
            flexShrink: 0,
          }}
        >
          {logoUrl ? (
            <img src={logoUrl} alt="Business logo" style={{ width: 72, height: 72, objectFit: 'cover' }} />
          ) : (
            <AppText variant="caption" color={colors.inkSubtle} center style={{ whiteSpace: 'pre-line' }}>
              {'Add\nlogo'}
            </AppText>
          )}
          {imageBusy ? (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(251,249,246,0.7)',
              }}
            >
              <span
                className="animate-spin"
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: '50%',
                  border: `2px solid ${colors.primarySoft}`,
                  borderTopColor: colors.primary,
                }}
              />
            </div>
          ) : null}
        </button>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: spacing.xxs, alignItems: 'flex-start' }}>
          <button
            type="button"
            onClick={() => void chooseLogo()}
            style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'left' }}
          >
            <AppText variant="label">{logoUrl ? 'Change logo' : 'Business logo'}</AppText>
          </button>
          <AppText variant="caption" color={colors.inkMuted}>
            Square image, compressed automatically. Optional.
          </AppText>
          {logoUrl ? (
            <button
              type="button"
              aria-label="Remove business logo"
              onClick={() => setLogoUrl(undefined)}
              style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
            >
              <AppText variant="caption" color={colors.danger}>
                Remove
              </AppText>
            </button>
          ) : null}
        </div>
      </div>

      {imageError ? (
        <div style={{ backgroundColor: colors.dangerSoft, borderRadius: radius.sm, padding: spacing.md }}>
          <AppText variant="caption" color={colors.danger}>
            {imageError}
          </AppText>
        </div>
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

      <LocationPicker
        country={country}
        state={state}
        town={town}
        onChangeCountry={setCountry}
        onChangeState={setState}
        onChangeTown={setTown}
        compact
      />

      <button
        type="button"
        aria-expanded={showMore}
        aria-label={showMore ? 'Hide extra details' : 'Add extra details'}
        onClick={() => setShowMore((value) => !value)}
        style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'left' }}
      >
        <AppText variant="label" color={colors.primary}>
          {showMore ? '− Hide extra details' : '+ Add extra details (optional)'}
        </AppText>
      </button>

      {showMore ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.lg }}>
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
        </div>
      ) : null}

      <div
        style={{
          padding: spacing.md,
          borderRadius: radius.md,
          backgroundColor: colors.surfaceMuted,
          border: `1px solid ${colors.hairline}`,
          display: 'flex',
          flexDirection: 'column',
          gap: spacing.xs,
        }}
      >
        <AppText variant="label" weight="semiBold">
          Tailor community directory
        </AppText>
        <Checkbox
          checked={discoverableInDirectory}
          onChange={setDiscoverableInDirectory}
          label="Allow other tailors to find my studio name, area, and WhatsApp in the Tailor Directory for community & cooperative invites."
        />
        <AppText variant="caption" color={colors.inkSubtle}>
          Your customers and measurements always remain private.
        </AppText>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md, marginTop: spacing.sm }}>
        <Button label={submitLabel} onPress={submit} loading={busy} />
        {footer}
      </div>
    </div>
  );
}
