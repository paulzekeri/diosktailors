import { describe, expect, it } from 'vitest';

import type { BusinessProfile } from '@/data/types';
import {
  EMPTY_BUSINESS_FORM,
  toBusinessFormValues,
  toBusinessProfilePatch,
  validateBusinessForm,
  type BusinessFormValues,
} from '../validation';

const validForm: BusinessFormValues = {
  ...EMPTY_BUSINESS_FORM,
  businessName: '  Adaeze Couture ',
  whatsapp: '0803 123 4567',
};

function expectValid(values: BusinessFormValues) {
  const result = validateBusinessForm(values);
  if (!result.success) throw new Error(`expected a valid form, got ${JSON.stringify(result.errors)}`);
  return result.data;
}

function expectInvalid(values: BusinessFormValues) {
  const result = validateBusinessForm(values);
  if (result.success) throw new Error('expected the form to be invalid');
  return result.errors;
}

describe('validateBusinessForm', () => {
  it('accepts the two fields a business cannot do without', () => {
    const data = expectValid(validForm);
    expect(data.businessName).toBe('Adaeze Couture');
    expect(data.whatsapp).toBe('0803 123 4567');
  });

  it('requires a name of at least two characters', () => {
    expect(expectInvalid({ ...validForm, businessName: '' }).businessName).toBe('Enter your business or brand name');
    expect(expectInvalid({ ...validForm, businessName: ' A ' }).businessName).toBe(
      'Enter your business or brand name',
    );
    expect(expectInvalid({ ...validForm, businessName: 'x'.repeat(61) }).businessName).toBe(
      'Keep the name under 60 characters',
    );
  });

  it('requires a WhatsApp number it can normalise', () => {
    expect(expectInvalid({ ...validForm, whatsapp: '' }).whatsapp).toBe('Enter your WhatsApp number');
    expect(expectInvalid({ ...validForm, whatsapp: '12345' }).whatsapp).toBe(
      'Enter a valid number, e.g. 0803 123 4567',
    );
  });

  it('validates phone and email only when they are filled in', () => {
    expect(expectValid({ ...validForm, phone: '', email: '' }).phone).toBe('');
    expect(expectInvalid({ ...validForm, phone: 'nope' }).phone).toBe(
      'Use a valid phone number, e.g. 0803 123 4567',
    );
    expect(expectInvalid({ ...validForm, email: 'nope' }).email).toBe('Enter a valid email address');
  });

  it('caps the long free-text fields', () => {
    expect(expectInvalid({ ...validForm, address: 'x'.repeat(121) }).address).toBe(
      'Keep the address under 120 characters',
    );
    expect(expectInvalid({ ...validForm, registrationInfo: 'x'.repeat(81) }).registrationInfo).toBe(
      'Keep the registration info under 80 characters',
    );
  });
});

describe('toBusinessProfilePatch', () => {
  it('normalises phones and keeps socials that were filled in', () => {
    const data = expectValid({
      ...validForm,
      phone: '0805 987 6543',
      email: 'studio@example.com',
      instagram: '@adaezecouture',
      address: 'Lekki Phase 1, Lagos',
    });
    const patch = toBusinessProfilePatch(data);

    expect(patch.whatsappNumber).toBe('+2348031234567');
    expect(patch.phoneNumber).toBe('+2348059876543');
    expect(patch.email).toBe('studio@example.com');
    expect(patch.socialMedia).toEqual({
      instagram: '@adaezecouture',
      facebook: undefined,
      tiktok: undefined,
    });
    expect(patch.address).toBe('Lekki Phase 1, Lagos');
  });

  it('clears optional fields instead of storing empty strings', () => {
    const patch = toBusinessProfilePatch(expectValid({ ...validForm, email: '', logoUrl: undefined }));
    expect(patch.email).toBeUndefined();
    expect(patch.phoneNumber).toBeUndefined();
    expect(patch.logoUrl).toBeUndefined();
    expect(patch.address).toBeUndefined();
  });

  it('refuses to build a patch from an unvalidated number', () => {
    const data = expectValid(validForm);
    expect(() => toBusinessProfilePatch({ ...data, whatsapp: 'nope' })).toThrow(/validated form/);
  });
});

describe('toBusinessFormValues', () => {
  const stored = {
    businessName: 'Adaeze Couture',
    whatsappNumber: '+2348031234567',
    phoneNumber: '+2348059876543',
    email: 'adaeze@dioks.app',
    logoUrl: 'file://logo.jpg',
    address: 'Lekki Phase 1, Lagos',
    socialMedia: { instagram: '@adaezecouture' },
    registrationInfo: 'RC 1234567',
  } as BusinessProfile;

  it('shows phones in local form and fills every blank', () => {
    const values = toBusinessFormValues(stored);
    expect(values.whatsapp).toBe('0803 123 4567');
    expect(values.phone).toBe('0805 987 6543');
    expect(values.facebook).toBe('');
    expect(values.tiktok).toBe('');
    expect(values.logoUrl).toBe('file://logo.jpg');
  });

  it('round-trips through the schema without drift', () => {
    const values = toBusinessFormValues(stored);
    const result = validateBusinessForm(values);
    if (!result.success) throw new Error(JSON.stringify(result.errors));

    const patch = toBusinessProfilePatch(result.data);
    expect(patch.whatsappNumber).toBe(stored.whatsappNumber);
    expect(patch.phoneNumber).toBe(stored.phoneNumber);
    expect(patch.email).toBe(stored.email);
    expect(patch.socialMedia.instagram).toBe('@adaezecouture');
    expect(patch.registrationInfo).toBe('RC 1234567');
  });
});
