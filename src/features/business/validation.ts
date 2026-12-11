/**
 * Business profile validation (screen 10 in onboarding, screen 33 in settings).
 * One schema for both, so the logo/name/WhatsApp rules cannot drift between the
 * first-run flow and the edit screen.
 */
import { z } from 'zod';

import type { BusinessProfile } from '@/data/types';
import { zodFieldErrors, type FieldErrors } from '@/lib/forms';
import { formatPhoneDisplay, toE164 } from '@/lib/phone';

const NAME_MAX = 60;
const LINE_MAX = 120;
const HANDLE_MAX = 60;
const REGISTRATION_MAX = 80;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const optionalPhone = z
  .string()
  .trim()
  .refine((value) => !value || toE164(value) !== null, { error: 'Use a valid phone number, e.g. 0803 123 4567' });

const optionalEmail = z
  .string()
  .trim()
  .refine((value) => !value || EMAIL_PATTERN.test(value), { error: 'Enter a valid email address' });

const optionalHandle = z
  .string()
  .trim()
  .max(HANDLE_MAX, `Keep the handle under ${HANDLE_MAX} characters`);

export const businessFormSchema = z.object({
  businessName: z
    .string()
    .trim()
    .min(2, 'Enter your business or brand name')
    .max(NAME_MAX, `Keep the name under ${NAME_MAX} characters`),
  whatsapp: z
    .string()
    .trim()
    .min(1, 'Enter your WhatsApp number')
    .refine((value) => toE164(value) !== null, { error: 'Enter a valid number, e.g. 0803 123 4567' }),
  phone: optionalPhone,
  email: optionalEmail,
  logoUrl: z.string().trim().optional(),
  address: z.string().trim().max(LINE_MAX, `Keep the address under ${LINE_MAX} characters`),
  country: z.string().trim().optional().default('Nigeria'),
  state: z.string().trim().optional().default(''),
  town: z.string().trim().optional().default(''),
  instagram: optionalHandle,
  facebook: optionalHandle,
  tiktok: optionalHandle,
  registrationInfo: z
    .string()
    .trim()
    .max(REGISTRATION_MAX, `Keep the registration info under ${REGISTRATION_MAX} characters`),
  discoverableInDirectory: z.boolean().optional().default(false),
});

export type BusinessFormValues = z.input<typeof businessFormSchema>;
export type ValidBusinessForm = z.output<typeof businessFormSchema>;

export const EMPTY_BUSINESS_FORM: BusinessFormValues = {
  businessName: '',
  whatsapp: '',
  phone: '',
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
  discoverableInDirectory: false,
};

export function validateBusinessForm(values: BusinessFormValues):
  | { success: true; data: ValidBusinessForm }
  | { success: false; errors: FieldErrors } {
  const result = businessFormSchema.safeParse(values);
  if (result.success) return { success: true, data: result.data };
  return { success: false, errors: zodFieldErrors(result.error) };
}

export type BusinessProfilePatch = Pick<
  BusinessProfile,
  | 'businessName'
  | 'whatsappNumber'
  | 'socialMedia'
  | 'phoneNumber'
  | 'email'
  | 'address'
  | 'country'
  | 'state'
  | 'town'
  | 'logoUrl'
  | 'registrationInfo'
  | 'discoverableInDirectory'
>;

/**
 * Repository patch. Empty optional fields become `undefined` so clearing a field
 * in settings actually clears it instead of storing an empty string.
 */
export function toBusinessProfilePatch(values: ValidBusinessForm): BusinessProfilePatch {
  const whatsappNumber = toE164(values.whatsapp);
  if (!whatsappNumber) {
    throw new Error('toBusinessProfilePatch needs a validated form — run validateBusinessForm first');
  }
  const phone = values.phone ? toE164(values.phone) : null;

  return {
    businessName: values.businessName,
    whatsappNumber,
    phoneNumber: phone ?? undefined,
    email: values.email || undefined,
    address: values.address || undefined,
    country: values.country || undefined,
    state: values.state || undefined,
    town: values.town || undefined,
    logoUrl: values.logoUrl || undefined,
    registrationInfo: values.registrationInfo || undefined,
    discoverableInDirectory: values.discoverableInDirectory ?? false,
    socialMedia: {
      instagram: values.instagram || undefined,
      facebook: values.facebook || undefined,
      tiktok: values.tiktok || undefined,
    },
  };
}

/** Prefill from the stored profile; phones are shown in local form. */
export function toBusinessFormValues(
  business: Pick<
    BusinessProfile,
    | 'businessName'
    | 'whatsappNumber'
    | 'phoneNumber'
    | 'email'
    | 'logoUrl'
    | 'address'
    | 'country'
    | 'state'
    | 'town'
    | 'socialMedia'
    | 'registrationInfo'
    | 'discoverableInDirectory'
  >,
): BusinessFormValues {
  return {
    ...EMPTY_BUSINESS_FORM,
    businessName: business.businessName,
    whatsapp: formatPhoneDisplay(business.whatsappNumber),
    phone: business.phoneNumber ? formatPhoneDisplay(business.phoneNumber) : '',
    email: business.email ?? '',
    logoUrl: business.logoUrl,
    address: business.address ?? '',
    country: business.country ?? 'Nigeria',
    state: business.state ?? '',
    town: business.town ?? '',
    instagram: business.socialMedia.instagram ?? '',
    facebook: business.socialMedia.facebook ?? '',
    tiktok: business.socialMedia.tiktok ?? '',
    registrationInfo: business.registrationInfo ?? '',
    discoverableInDirectory: business.discoverableInDirectory ?? false,
  };
}
