import type { Category, CategoryField, CategoryGender, FieldGroup, Gender } from './types';

/**
 * The standard garment catalogue (R2.2a): what every tailor sees before adding
 * anything of their own. These rows are **platform-owned** — `businessId: null` — so
 * the admin maintains the list once and every business reads it. In P10 that becomes
 * `categories.business_id is null`, and RLS gives tailors the read and no write
 * (R2 plan §8.3).
 *
 * Two rules this file exists to protect, both inherited from `templates.ts`:
 *  1. a field's `id` is **permanent** — it is the key inside `CategoryMeasurement.data`,
 *     so relabelling "Chest" can never re-point a saved number;
 *  2. a garment is **data, not a screen** — the form renders whatever fields the
 *     repository returns, which is what lets the admin change the list without a build.
 *
 * Approved 5 December 2026: the four new ids marked ★ in `R2_2_MEASUREMENTS_SPEC.md`
 * (`ankle`, `danshiki_length`, `shorts_length`, `kaftan_length`) plus `crotch_rise`.
 * Children's garments are deferred to P14, when the admin manages the list; until then
 * school uniforms are measured under **Custom / Other**.
 */

type FieldDef = readonly [id: string, label: string, group: FieldGroup, bodyAnchor: string];

/**
 * One definition per measurement, shared by every garment that uses it, so "Waist"
 * cannot mean two different things on two categories. `bodyAnchor` is the hotspot the
 * R2.2f body diagram draws; length fields anchor to the line they describe.
 */
const FIELD_LIBRARY: ReadonlyArray<FieldDef> = [
  // Upper body
  ['neck', 'Neck', 'upper', 'neck'],
  ['shoulder', 'Shoulder', 'upper', 'shoulder'],
  ['chest', 'Chest', 'upper', 'chest'],
  ['bust', 'Bust', 'upper', 'bust'],
  ['under_bust', 'Under bust', 'upper', 'under_bust'],
  ['bicep', 'Bicep', 'upper', 'bicep'],
  ['wrist', 'Wrist', 'upper', 'wrist'],
  ['waist', 'Waist', 'upper', 'waist'],
  ['hip', 'Hip', 'upper', 'hip'],
  // Lower body
  ['crotch_rise', 'Crotch / rise', 'lower', 'crotch'],
  ['thigh', 'Thigh', 'lower', 'thigh'],
  ['knee', 'Knee', 'lower', 'knee'],
  ['ankle', 'Ankle', 'lower', 'ankle'],
  ['inseam', 'Inseam', 'lower', 'inseam'],
  // Lengths
  ['sleeve_length', 'Sleeve length', 'length', 'sleeve'],
  ['shirt_length', 'Shirt length', 'length', 'torso_length'],
  ['top_length', 'Top length', 'length', 'torso_length'],
  ['jacket_length', 'Jacket length', 'length', 'torso_length'],
  ['danshiki_length', 'Danshiki length', 'length', 'torso_length'],
  ['gown_length', 'Gown length', 'length', 'full_length'],
  ['kaftan_length', 'Kaftan length', 'length', 'full_length'],
  ['skirt_length', 'Skirt length', 'length', 'skirt_length'],
  ['shorts_length', 'Shorts length', 'length', 'leg_length'],
  ['trouser_length', 'Trouser length', 'length', 'leg_length'],
  ['back_length', 'Back length', 'length', 'back_length'],
  ['front_length', 'Front length', 'length', 'front_length'],
];

const FIELD_BY_ID = new Map<string, FieldDef>(FIELD_LIBRARY.map((def) => [def[0], def]));

/**
 * A garment's fields in the order they are measured. Every category requires its
 * first six fields and leaves the rest optional (the behaviour P6 shipped); where a
 * suit also carries lower-body fields they sit at the end, so the upper-body
 * essentials stay inside the required six.
 */
function fieldsFor(fieldIds: ReadonlyArray<string>): CategoryField[] {
  return fieldIds.map((id, index) => {
    const def = FIELD_BY_ID.get(id);
    if (!def) throw new Error(`Unknown measurement field "${id}" in the category catalogue`);
    const [fieldId, label, group, bodyAnchor] = def;
    return {
      id: fieldId,
      label,
      group,
      type: 'number',
      unit: 'inches',
      required: index < 6,
      order: index + 1,
      bodyAnchor,
    };
  });
}

/** Platform rows share one timestamp: the catalogue is a migration, not a user action. */
const CATALOGUE_CREATED_AT = '2026-11-01T00:00:00.000Z';

function category(
  id: string,
  name: string,
  gender: CategoryGender,
  order: number,
  fieldIds: ReadonlyArray<string> = [],
): Category {
  return {
    id,
    businessId: null,
    name,
    gender,
    fields: fieldsFor(fieldIds),
    order,
    createdAt: CATALOGUE_CREATED_AT,
  };
}

/** 14 garments: 7 menswear, 6 womenswear, 1 unisex catch-all. */
export const STANDARD_CATEGORIES: ReadonlyArray<Category> = [
  category('cat_men_tee_long', 'Long-sleeve tee', 'male', 1, [
    'neck',
    'shoulder',
    'chest',
    'sleeve_length',
    'bicep',
    'wrist',
    'shirt_length',
  ]),
  category('cat_men_tee_short', 'Short-sleeve tee', 'male', 2, [
    'neck',
    'shoulder',
    'chest',
    'sleeve_length',
    'shirt_length',
  ]),
  category('cat_men_polo', 'Polo', 'male', 3, [
    'neck',
    'shoulder',
    'chest',
    'waist',
    'sleeve_length',
    'shirt_length',
  ]),
  category('cat_men_trouser', 'Trouser', 'male', 4, [
    'waist',
    'hip',
    'crotch_rise',
    'thigh',
    'knee',
    'trouser_length',
    'inseam',
    'ankle',
  ]),
  category('cat_men_danshiki', 'Danshiki', 'male', 5, [
    'neck',
    'shoulder',
    'chest',
    'sleeve_length',
    'waist',
    'hip',
    'danshiki_length',
  ]),
  category('cat_men_suit', 'Suit (two-piece)', 'male', 6, [
    'neck',
    'shoulder',
    'chest',
    'waist',
    'hip',
    'sleeve_length',
    'bicep',
    'wrist',
    'jacket_length',
    'thigh',
    'knee',
    'trouser_length',
    'inseam',
    'crotch_rise',
  ]),
  category('cat_men_shorts', 'Shorts', 'male', 7, [
    'waist',
    'hip',
    'thigh',
    'inseam',
    'shorts_length',
  ]),
  category('cat_women_gown', 'Gown / dress', 'female', 8, [
    'bust',
    'under_bust',
    'waist',
    'hip',
    'shoulder',
    'sleeve_length',
    'back_length',
    'front_length',
    'gown_length',
  ]),
  category('cat_women_blouse', 'Blouse / top', 'female', 9, [
    'bust',
    'waist',
    'shoulder',
    'sleeve_length',
    'neck',
    'top_length',
  ]),
  category('cat_women_skirt', 'Skirt', 'female', 10, ['waist', 'hip', 'skirt_length']),
  category('cat_women_trouser', 'Trouser', 'female', 11, [
    'waist',
    'hip',
    'crotch_rise',
    'thigh',
    'knee',
    'trouser_length',
    'inseam',
    'ankle',
  ]),
  category('cat_women_kaftan', 'Kaftan / abaya', 'female', 12, [
    'bust',
    'waist',
    'hip',
    'shoulder',
    'sleeve_length',
    'kaftan_length',
  ]),
  category('cat_women_suit', 'Two-piece suit', 'female', 13, [
    'bust',
    'waist',
    'hip',
    'shoulder',
    'sleeve_length',
    'jacket_length',
    'skirt_length',
    'trouser_length',
    'crotch_rise',
  ]),
  /**
   * Empty on purpose: the tailor adds the fields they need, and it is where the old
   * versioned demo measurement is filed (spec §5) so nothing in the demo looks empty.
   */
  category('cat_unisex_custom', 'Custom / Other', 'unisex', 14),
];

/** Catalogue order; archived garments last so a live one always comes first. */
export function orderedCategories(categories: ReadonlyArray<Category>): Category[] {
  return [...categories].sort(
    (a, b) => Number(Boolean(a.archivedAt)) - Number(Boolean(b.archivedAt)) || a.order - b.order,
  );
}

/**
 * Gender routing (spec §1): a customer is offered their own gender's garments plus
 * every `unisex` one. No gender on file — or `other` — sees the full list, because
 * hiding garments behind a field the tailor never filled in would look like a bug.
 */
export function categoriesForGender(
  categories: ReadonlyArray<Category>,
  gender?: Gender,
): Category[] {
  const applicable =
    !gender || gender === 'other'
      ? categories
      : categories.filter((entry) => entry.gender === 'unisex' || entry.gender === gender);
  return orderedCategories(applicable);
}

/**
 * Fresh copies for the mock database. The constants above are frozen in practice: a
 * tailor renaming a field must never rewrite the platform catalogue in memory.
 */
export function createStandardCategories(): Category[] {
  return STANDARD_CATEGORIES.map((standard) => ({
    ...standard,
    fields: standard.fields.map((field) => ({ ...field })),
  }));
}

