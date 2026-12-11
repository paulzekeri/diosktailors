import { describe, expect, it } from 'vitest';

import { STANDARD_CATEGORIES, type CategoryField } from '@/data';

import {
  convertDraft,
  draftFromValues,
  groupFields,
  measurementProgress,
  parseFieldValue,
  validateFieldValue,
  validateMeasurement,
} from '../validation';

/** A real garment, not a fixture: the catalogue's Gown has 21 fields, 4 core required. */
const GOWN: CategoryField[] = STANDARD_CATEGORIES.find((category) => category.id === 'cat_women_gown')
  ?.fields as CategoryField[];

const REQUIRED_DRAFT = {
  shoulder: '15 1/2',
  bust: '38',
  waist: '32 1/2',
  hip: '41',
};

const bustField = GOWN.find((field) => field.id === 'bust')!;

describe('groupFields', () => {
  it('splits a standard measurement book garment into A-G subsection display order', () => {
    const sections = groupFields(GOWN);
    expect(sections.map((section) => section.label)).toEqual([
      'A. Length Measurements',
      'B. Shoulder Measurement',
      'C. Sleeve Length',
      'D. Sleeve Circumference',
      'E. Body Circumference',
      'F. Bust and Body Position Measurements',
      'G. Neck Measurements',
    ]);
    expect(sections[0].fields[0].id).toBe('full_length');
  });

  it('falls back to Upper body / Lower body / Lengths for custom categories without sections', () => {
    const customFields: CategoryField[] = [
      { id: 'chest', label: 'Chest', group: 'upper', type: 'number', order: 1 },
      { id: 'skirt_len', label: 'Skirt length', group: 'length', type: 'number', order: 2 },
    ];
    const sections = groupFields(customFields);
    expect(sections.map((s) => s.label)).toEqual(['Upper body', 'Lengths']);
  });

  it('drops empty groups', () => {
    expect(groupFields([])).toEqual([]);
  });
});

describe('parseFieldValue', () => {
  it('reads fractions and snaps to the unit step', () => {
    expect(parseFieldValue('32 1/2', 'inches')).toBe(32.5);
    expect(parseFieldValue('  ', 'inches')).toBeNull();
  });
});

describe('validateFieldValue', () => {
  it('reports nothing for a blank optional field and an error for a blank required one', () => {
    expect(validateFieldValue(bustField, '', 'inches')).toBe('Enter bust circumference');
    expect(validateFieldValue({ ...bustField, required: false }, '', 'inches')).toBeUndefined();
  });

  it('rejects text it cannot read and values outside a body-plausible range', () => {
    expect(validateFieldValue(bustField, 'abc', 'inches')).toBe('Enter a number, e.g. 32 or 32 1/2');
    expect(validateFieldValue(bustField, '130', 'inches')).toBe('Use 0.5–120 in');
    expect(validateFieldValue(bustField, '0.5', 'cm')).toBe('Use 1–300 cm');
    expect(validateFieldValue(bustField, '60', 'cm')).toBeUndefined();
  });
});

describe('validateMeasurement', () => {
  it('counts what is missing rather than failing on the first field', () => {
    const result = validateMeasurement(GOWN, {}, 'inches');
    expect(result.filled).toBe(0);
    expect(result.total).toBe(21);
    expect(result.requiredMissing).toBe(4);
    expect(result.valid).toBe(false);
    expect(result.errors.bust).toBe('Enter bust circumference');
  });

  it('is valid once the required fields parse', () => {
    const result = validateMeasurement(GOWN, REQUIRED_DRAFT, 'inches');
    expect(result.errors.waist).toBeUndefined();
    expect(result.values.waist).toBe(32.5);
    expect(result.values.hip).toBe(41);
    expect(result.values.full_length).toBeNull();
    expect(result.filled).toBe(4);
    expect(result.requiredMissing).toBe(0);
    expect(result.valid).toBe(true);
  });

  it('keeps a per-field error and is not valid when a required field is junk', () => {
    const result = validateMeasurement(GOWN, { ...REQUIRED_DRAFT, waist: '3/2/1' }, 'inches');
    expect(result.errors.waist).toBe('Enter a number, e.g. 32 or 32 1/2');
    expect(result.requiredMissing).toBe(1);
    expect(result.valid).toBe(false);
  });

  it('allows changing one or two fields when allowPartial is true for edits', () => {
    const oneField = validateMeasurement(GOWN, { waist: '33' }, 'inches', { allowPartial: true });
    expect(oneField.valid).toBe(true);
    expect(oneField.filled).toBe(1);
    expect(oneField.requiredMissing).toBe(0);
    expect(oneField.errors.bust).toBeUndefined();
    expect(oneField.values.waist).toBe(33);

    const empty = validateMeasurement(GOWN, {}, 'inches', { allowPartial: true });
    expect(empty.valid).toBe(false);
    expect(empty.filled).toBe(0);

    const badNumber = validateMeasurement(GOWN, { waist: 'abc' }, 'inches', { allowPartial: true });
    expect(badNumber.valid).toBe(false);
    expect(badNumber.errors.waist).toBe('Enter a number, e.g. 32 or 32 1/2');
  });
});

describe('measurementProgress', () => {
  it('reports filled over total', () => {
    expect(measurementProgress(GOWN, { bust: 38, waist: 32 })).toMatchObject({ filled: 2, total: 21 });
    expect(measurementProgress(GOWN, {}).ratio).toBe(0);
  });
});

describe('convertDraft', () => {
  it('re-expresses typed values when the unit toggle moves', () => {
    expect(convertDraft({ waist: '32 1/2' }, 'inches', 'cm')).toEqual({ waist: '82.6' });
    expect(convertDraft({ waist: '82.55' }, 'cm', 'inches')).toEqual({ waist: '32 1/2' });
  });

  it('leaves junk alone instead of wiping it', () => {
    expect(convertDraft({ waist: 'abc' }, 'inches', 'cm')).toEqual({ waist: 'abc' });
    expect(convertDraft({ waist: '' }, 'inches', 'cm')).toEqual({ waist: '' });
  });

  it('is a no-op for the same unit', () => {
    const draft = { waist: '32 1/2' };
    expect(convertDraft(draft, 'inches', 'inches')).toBe(draft);
  });
});

describe('draftFromValues', () => {
  it('pre-fills a draft with the saved garment for one-tap reuse', () => {
    expect(draftFromValues(GOWN, { bust: 38, waist: 32.5 }, 'inches')).toMatchObject({
      bust: '38',
      waist: '32 1/2',
      hip: '',
    });
  });
});
