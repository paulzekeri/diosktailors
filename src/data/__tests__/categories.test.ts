import { describe, expect, it } from 'vitest';

import {
  STANDARD_CATEGORIES,
  categoriesForGender,
  createStandardCategories,
  orderedCategories,
} from '../categories';

const allFields = () => STANDARD_CATEGORIES.flatMap((category) => category.fields);

describe('standard category catalogue (Nigerian Measurement Book)', () => {
  const countByGender = (gender: string) =>
    STANDARD_CATEGORIES.filter((category) => category.gender === gender).length;

  it('ships 3 male categories, 6 female categories, and 1 unisex catch-all (10 total)', () => {
    expect(STANDARD_CATEGORIES).toHaveLength(10);
    expect([countByGender('male'), countByGender('female'), countByGender('unisex')]).toEqual([
      3, 6, 1,
    ]);
  });

  it('has exact field counts matching Men (25, 1, 9) and Women (1, 21, 20, 12, 6, 8)', () => {
    const byId = Object.fromEntries(STANDARD_CATEGORIES.map((c) => [c.id, c]));

    expect(byId.cat_men_upper_body?.fields).toHaveLength(25);
    expect(byId.cat_men_headgear?.fields).toHaveLength(1);
    expect(byId.cat_men_lower_body?.fields).toHaveLength(9);

    expect(byId.cat_women_headgear?.fields).toHaveLength(1);
    expect(byId.cat_women_gown?.fields).toHaveLength(21);
    expect(byId.cat_women_blouse?.fields).toHaveLength(20);
    expect(byId.cat_women_english_shirt?.fields).toHaveLength(12);
    expect(byId.cat_women_skirt?.fields).toHaveLength(6);
    expect(byId.cat_women_pant?.fields).toHaveLength(8);
  });

  it('belongs to the platform, so no tailor can edit it', () => {
    expect(STANDARD_CATEGORIES.every((category) => category.businessId === null)).toBe(true);
  });

  it('has unique ids and order numbers, and unique names within a gender', () => {
    const ids = STANDARD_CATEGORIES.map((category) => category.id);
    expect(new Set(ids).size, 'duplicate category id').toBe(ids.length);

    const orders = STANDARD_CATEGORIES.map((category) => category.order);
    expect(new Set(orders).size, 'duplicate category order').toBe(orders.length);

    for (const gender of ['male', 'female', 'unisex']) {
      const names = STANDARD_CATEGORIES.filter((entry) => entry.gender === gender).map(
        (entry) => entry.name,
      );
      expect(new Set(names).size, `duplicate ${gender} category name`).toBe(names.length);
    }
  });

  it('keys every field by a unique, permanent id and unique label per category', () => {
    for (const category of STANDARD_CATEGORIES) {
      const ids = category.fields.map((field) => field.id);
      expect(new Set(ids).size, `duplicate field id in ${category.name}`).toBe(ids.length);

      const labels = category.fields.map((field) => field.label.trim().toLowerCase());
      expect(new Set(labels).size, `duplicate label in ${category.name}`).toBe(labels.length);
    }
  });

  it('numbers fields 1..n, uses inches by default, and sets core required fields cleanly', () => {
    for (const category of STANDARD_CATEGORIES) {
      expect(category.fields.map((field) => field.order)).toEqual(
        category.fields.map((_, index) => index + 1),
      );
      if (category.fields.length > 0) {
        expect(category.fields.some((field) => field.required)).toBe(true);
      }
      for (const field of category.fields) {
        expect(field.unit).toBe('inches');
      }
    }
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

describe('gender routing', () => {
  it('offers a man the 3 menswear categories plus unisex, never womenswear', () => {
    const offered = categoriesForGender(STANDARD_CATEGORIES, 'male');
    expect(offered).toHaveLength(4);
    expect(offered.some((category) => category.gender === 'female')).toBe(false);
  });

  it('offers a woman the 6 womenswear categories plus unisex, never menswear', () => {
    const offered = categoriesForGender(STANDARD_CATEGORIES, 'female');
    expect(offered).toHaveLength(7);
    expect(offered.some((category) => category.gender === 'male')).toBe(false);
  });

  it('offers everything when no gender is on file, or the customer is `other`', () => {
    expect(categoriesForGender(STANDARD_CATEGORIES)).toHaveLength(10);
    expect(categoriesForGender(STANDARD_CATEGORIES, 'other')).toHaveLength(10);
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
    expect(STANDARD_CATEGORIES[0].fields).toHaveLength(25);
  });

  it('sorts archived garments after the live ones', () => {
    const categories = createStandardCategories();
    categories[0].archivedAt = '2026-12-05T00:00:00.000Z';

    const ordered = orderedCategories(categories);
    expect(ordered[ordered.length - 1]?.id).toBe(categories[0].id);
    expect(ordered.slice(0, -1).every((category) => !category.archivedAt)).toBe(true);
  });
});
