import { describe, expect, it } from 'vitest';

import { STANDARD_CATEGORIES, type Category } from '@/data';

import { buildMeasurementShareMessage, measurementSummary } from '../share';

const gown: Category = STANDARD_CATEGORIES.find((entry) => entry.id === 'cat_women_gown') as Category;
const BODY = '{{customer}} — {{category}} ({{gender}}), {{date}}:\n{{fields}}\n— {{business}}';

const measurement = {
  data: { bust: 38, waist: 32.5, hip: null, full_length: 58 } as Record<string, number | null>,
  unit: 'inches' as const,
  updatedAt: '2026-12-03T09:00:00.000Z',
};

describe('measurementSummary', () => {
  it('prints only the fields that hold a number, in garment order', () => {
    expect(measurementSummary(gown, measurement)).toBe(
      'Full length 58" · Bust circumference 38" · Waist circumference 32 1/2"',
    );
  });

  it('is empty for a garment with no numbers', () => {
    expect(measurementSummary(gown, { data: {}, unit: 'inches' })).toBe('');
  });

  it('respects the unit the numbers were recorded in', () => {
    expect(measurementSummary(gown, { data: { bust: 96.5 }, unit: 'cm' })).toBe(
      'Bust circumference 96.5 cm',
    );
  });
});

describe('buildMeasurementShareMessage', () => {
  const message = buildMeasurementShareMessage({
    body: BODY,
    customerName: 'Adaeze Okafor',
    category: gown,
    measurement,
    businessName: 'Adaeze Couture',
    dateLabel: '3 Dec',
  });

  it('fills every token the share template uses', () => {
    expect(message).not.toContain('{{');
    expect(message).toContain('Adaeze — Gown (women), 3 Dec:');
    expect(message).toContain('Bust circumference 38"');
    expect(message).toContain('Adaeze Couture');
  });

  it('uses the first name only, and leaves unknown tokens visible', () => {
    const custom = buildMeasurementShareMessage({
      body: 'Hi {{customer}}, {{nonsense}}',
      customerName: 'Bola Adeyemi',
      category: gown,
      measurement,
      businessName: 'Adaeze Couture',
      dateLabel: '3 Dec',
    });
    expect(custom).toBe('Hi Bola, {{nonsense}}');
  });
});
