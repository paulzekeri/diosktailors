import { describe, expect, it } from 'vitest';

import {
  STANDARD_CATEGORIES,
  categoriesForGender,
  createStandardCategories,
  orderedCategories,
} from '../categories';

/**
 * Ids that existed before R2.2 (the P6 templates, now deleted). A number saved under
 * one of these must still find a garment that defines it, or the migration would
 * orphan it. `armhole` is the one deliberate omission — no approved garment uses it,
 * and the Custom / Other row keeps its values anyway.
 */
const LEGACY_FIELD_IDS = [
  'neck',
  'shoulder',
  'chest',
  'bust',
  'under_bust',
  'waist',
  'hip',
  'bicep',
  'wrist',
  'sleeve_length',
  'shirt_length',
  'jacket_length',
  'top_length',
  'back_length',
  'front_length',
  'gown_length',
  'skirt_length',
  'trouser_length',
  'inseam',
  'thigh',
  'knee',
];

/** Approved 5 Dec 2026: the four ★ ids in the spec plus crotch/rise. */
const NEW_FIELD_IDS = ['ankle', 'crotch_rise', 'danshiki_length', 'kaftan_length', 'shorts_length'];

const allFields = () => STANDARD_CATEGORIES.flatMap((category) => category.fields);

describe('standard category catalogue (R2.2a)', () => {
  const countByGender = (gender: string) =>
    STANDARD_CATEGORIES.filter((category) => category.gender === gender).length;

  it('ships 14 garments: 7 menswear, 6 womenswear, 1 unisex', () => {
    expect(STANDARD_CATEGORIES).toHaveLength(14);
    expect([countByGender('male'), countByGender('female'), countByGender('unisex')]).toEqual([
      7, 6, 1,
    ]);
  });

  it('belongs to the platform, so no tailor can edit it', () => {
    expect(STANDARD_CATEGORIES.every((category) => category.businessId === null)).toBe(true);
  });

  it('has unique ids and order numbers, and unique names within a gender', () => {
    const ids = STANDARD_CATEGORIES.map((category) => category.id);
    expect(new Set(ids).size, 'duplicate category id').toBe(ids.length);

    const orders = STANDARD_CATEGORIES.map((category) => category.order);
    expect(new Set(orders).size, 'duplicate category order').toBe(orders.length);

    // "Trouser" exists for men and for women; a name only has to be unique per gender.
    for (const gender of ['male', 'female', 'unisex']) {
      const names = STANDARD_CATEGORIES.filter((entry) => entry.gender === gender).map(
        (entry) => entry.name,
      );
      expect(new Set(names).size, `duplicate ${gender} category name`).toBe(names.length);
    }
  });

  it('keys every field by a unique, permanent id', () => {
    for (const category of STANDARD_CATEGORIES) {
      const ids = category.fields.map((field) => field.id);
      expect(new Set(ids).size, `duplicate field id in ${category.name}`).toBe(ids.length);
    }
  });

  it('never labels two fields of one garment the same', () => {
    for (const category of STANDARD_CATEGORIES) {
      const labels = category.fields.map((field) => field.label.trim().toLowerCase());
      expect(new Set(labels).size, `duplicate label in ${category.name}`).toBe(labels.length);
    }
  });

  it('numbers fields 1..n and requires only the first six', () => {
    for (const category of STANDARD_CATEGORIES) {
      expect(category.fields.map((field) => field.order)).toEqual(
        category.fields.map((_, index) => index + 1),
      );
      expect(category.fields.filter((field) => field.required)).toHaveLength(
        Math.min(6, category.fields.length),
      );
    }
  });

  it('still defines every id a saved number could be keyed by', () => {
    const ids = new Set(allFields().map((field) => field.id));
    for (const legacyId of LEGACY_FIELD_IDS) {
      expect(ids.has(legacyId), `no garment defines "${legacyId}"`).toBe(true);
    }
    for (const field of allFields()) expect(field.unit).toBe('inches');
  });

  it('adds exactly the five approved field ids and nothing else', () => {
    const legacyIds = new Set(LEGACY_FIELD_IDS);
    const added = [...new Set(allFields().map((field) => field.id))].filter(
      (id) => !legacyIds.has(id),
    );
    expect(added.sort()).toEqual([...NEW_FIELD_IDS].sort());
  });

  it('measures the rise wherever it measures a trouser length', () => {
    const trousers = STANDARD_CATEGORIES.filter((category) =>
      category.fields.some((field) => field.id === 'trouser_length'),
    );
    expect(trousers.map((category) => category.id)).toEqual([
      'cat_men_trouser',
      'cat_men_suit',
      'cat_women_trouser',
      'cat_women_suit',
    ]);
    expect(trousers.every((c) => c.fields.some((f) => f.id === 'crotch_rise'))).toBe(true);
  });

  it('points every standard field at a body-diagram anchor', () => {
    for (const field of allFields()) {
      expect(field.bodyAnchor, `${field.id} has no body anchor`).toBeTruthy();
    }
  });

  it('leaves Custom / Other empty, unisex and last in the list', () => {
    const custom = STANDARD_CATEGORIES.find((category) => category.id === 'cat_unisex_custom');
    expect(custom?.fields).toEqual([]);
    expect(custom?.gender).toBe('unisex');
    expect(Math.max(...STANDARD_CATEGORIES.map((category) => category.order))).toBe(custom?.order);
  });
});

describe('gender routing (spec §1)', () => {
  it('offers a man menswear plus unisex, never womenswear', () => {
    const offered = categoriesForGender(STANDARD_CATEGORIES, 'male');
    expect(offered).toHaveLength(8);
    expect(offered.some((category) => category.gender === 'female')).toBe(false);
  });

  it('offers a woman womenswear plus unisex, never menswear', () => {
    const offered = categoriesForGender(STANDARD_CATEGORIES, 'female');
    expect(offered).toHaveLength(7);
    expect(offered.some((category) => category.gender === 'male')).toBe(false);
  });

  it('offers everything when no gender is on file, or the customer is `other`', () => {
    expect(categoriesForGender(STANDARD_CATEGORIES)).toHaveLength(14);
    expect(categoriesForGender(STANDARD_CATEGORIES, 'other')).toHaveLength(14);
  });

  it('keeps catalogue order and never repeats a garment', () => {
    const offered = categoriesForGender(STANDARD_CATEGORIES, 'female');
    const orders = offered.map((category) => category.order);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    expect(new Set(offered.map((category) => category.id)).size).toBe(offered.length);
  });
});

describe('catalogue copies', () => {
  it('hands the database copies, so a rename never rewrites the standard list', () => {
    const copy = createStandardCategories();
    copy[0].name = 'Renamed';
    copy[0].fields[0].label = 'Renamed';
    copy[0].fields.push({ ...copy[0].fields[0], id: 'extra', order: 99 });

    expect(STANDARD_CATEGORIES[0].name).not.toBe('Renamed');
    expect(STANDARD_CATEGORIES[0].fields[0].label).not.toBe('Renamed');
    expect(STANDARD_CATEGORIES[0].fields).toHaveLength(7);
  });

  it('sorts archived garments after the live ones', () => {
    const categories = createStandardCategories();
    categories[0].archivedAt = '2026-12-05T00:00:00.000Z';

    const ordered = orderedCategories(categories);
    expect(ordered[ordered.length - 1]?.id).toBe(categories[0].id);
    expect(ordered.slice(0, -1).every((category) => !category.archivedAt)).toBe(true);
  });
});
