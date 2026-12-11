import type { Category, CategoryField, CategoryGender, FieldGroup, Gender } from './types';

/**
 * Standard Nigerian tailoring Measurement Book catalogue:
 * - Men's Measurement Chart: 3 categories (Upper Body, Head Gear, Lower Body)
 * - Female Measurement Chart: 6 categories (Headgear, Gown, Upper Body – Blouse,
 *   Upper Body – English Shirt, Lower Body – Skirt, Lower Body – Pant)
 * - Unisex catch-all: Custom / Other
 *
 * Rules:
 *  1. A field's `id` is permanent — it is the key inside `CategoryMeasurement.data`.
 *  2. Each garment category carries a dedicated `bodyAnchor` per field aligned to
 *     the 3 Men's and 6 Women's schematics in `BodyDiagram.tsx`.
 */

interface FieldSpec {
  id: string;
  label: string;
  group: FieldGroup;
  section: string;
  bodyAnchor: string;
  required?: boolean;
}

function f(
  id: string,
  label: string,
  group: FieldGroup,
  section: string,
  bodyAnchor: string,
  required = false,
): FieldSpec {
  return { id, label, group, section, bodyAnchor, required };
}

function buildFields(specs: ReadonlyArray<FieldSpec>): CategoryField[] {
  return specs.map((spec, index) => ({
    id: spec.id,
    label: spec.label,
    group: spec.group,
    section: spec.section,
    type: 'number',
    unit: 'inches',
    required: spec.required ?? false,
    order: index + 1,
    bodyAnchor: spec.bodyAnchor,
  }));
}

/** Platform rows share one timestamp: the catalogue is a migration, not a user action. */
const CATALOGUE_CREATED_AT = '2026-11-01T00:00:00.000Z';

function category(
  id: string,
  name: string,
  gender: CategoryGender,
  order: number,
  specs: ReadonlyArray<FieldSpec> = [],
): Category {
  return {
    id,
    businessId: null,
    name,
    gender,
    fields: buildFields(specs),
    order,
    createdAt: CATALOGUE_CREATED_AT,
  };
}

/**
 * 10 standard rows: 3 Men's Measurement Book categories, 6 Female Measurement Chart
 * categories, and 1 unisex Custom / Other catch-all.
 */
export const STANDARD_CATEGORIES: ReadonlyArray<Category> = [
  // =========================================================================
  // MEN'S MEASUREMENT BOOK (3 Categories)
  // =========================================================================
  category('cat_men_upper_body', 'Upper Body Measurements', 'male', 1, [
    f('shoulder_to_waist_length', 'Shoulder to Waist Length', 'length', 'Lengths & Body Proportions', 'shoulder_to_waist'),
    f('shoulder_to_middle_finger_length', 'Shoulder to Middle Finger Length', 'length', 'Lengths & Body Proportions', 'shoulder_to_middle_finger'),
    f('shoulder_to_knee_length', 'Shoulder to Knee Length', 'length', 'Lengths & Body Proportions', 'shoulder_to_knee'),
    f('shoulder_to_shin_length', 'Shoulder to Shin Length (Three-Quarter Length)', 'length', 'Lengths & Body Proportions', 'shoulder_to_shin'),
    f('full_length', 'Full Length', 'length', 'Lengths & Body Proportions', 'full_length'),
    f('suit_length', 'Suit Length', 'length', 'Lengths & Body Proportions', 'suit_length'),
    f('shoulder', 'Shoulder to Shoulder (Back)', 'upper', 'Lengths & Body Proportions', 'shoulder', true),
    f('across_back', 'Across Back', 'upper', 'Lengths & Body Proportions', 'across_back'),
    f('across_chest', 'Across Chest', 'upper', 'Lengths & Body Proportions', 'across_chest'),
    f('chest', 'Round Chest', 'upper', 'Lengths & Body Proportions', 'chest', true),
    f('tummy', 'Round Tummy', 'upper', 'Lengths & Body Proportions', 'tummy'),
    f('shoulder_to_waist_navel', 'Shoulder to Waist (Navel)', 'length', 'Lengths & Body Proportions', 'shoulder_to_navel'),
    f('waist', 'Round Waist', 'upper', 'Lengths & Body Proportions', 'waist', true),
    f('shirt_length', 'Shirt Length', 'length', 'Lengths & Body Proportions', 'shirt_length'),
    f('short_sleeve_length', 'Short Sleeve Length', 'length', 'Sleeves & Wrist', 'short_sleeve_length'),
    f('three_quarter_sleeve_length', 'Three-Quarter Sleeve Length', 'length', 'Sleeves & Wrist', 'three_quarter_sleeve_length'),
    f('long_sleeve_length', 'Long Sleeve Length', 'length', 'Sleeves & Wrist', 'long_sleeve_length'),
    f('short_sleeve_circumference', 'Short Sleeve Circumference', 'upper', 'Sleeves & Wrist', 'short_sleeve_circ'),
    f('three_quarter_sleeve_circumference', 'Three-Quarter Sleeve Circumference', 'upper', 'Sleeves & Wrist', 'three_quarter_sleeve_circ'),
    f('wrist', 'Wrist Circumference', 'upper', 'Sleeves & Wrist', 'wrist'),
    f('shirt_neck_circumference', 'Shirt Neck Circumference', 'upper', 'Neck & Traditional Styles', 'shirt_neck'),
    f('traditional_neck_circumference', 'Traditional Neck Circumference', 'upper', 'Neck & Traditional Styles', 'traditional_neck'),
    f('full_agbada_sleeve_length', 'Full Agbada Sleeve Length', 'length', 'Neck & Traditional Styles', 'agbada_sleeve_length'),
    f('waistcoat_length', 'Waistcoat Length', 'length', 'Neck & Traditional Styles', 'waistcoat_length'),
    f('across_chest_length', 'Across Chest Length', 'length', 'Neck & Traditional Styles', 'across_chest_length'),
  ]),

  category('cat_men_headgear', 'Head Gear Measurements', 'male', 2, [
    f('head_circumference', 'Head Circumference', 'upper', 'Head Gear Measurements', 'head_circumference', true),
  ]),

  category('cat_men_lower_body', 'Lower Body Measurements', 'male', 3, [
    f('pant_length', 'Pant Length', 'length', 'Trouser & Knicker Lengths', 'pant_length'),
    f('knicker_length', 'Knicker Length', 'length', 'Trouser & Knicker Lengths', 'knicker_length'),
    f('three_quarter_trouser_length', 'Three-Quarter Trouser Length', 'length', 'Trouser & Knicker Lengths', 'three_quarter_trouser_length'),
    f('crotch_rise', 'Crotch Length', 'lower', 'Body & Leg Circumference', 'crotch'),
    f('waist', 'Waist Circumference', 'lower', 'Body & Leg Circumference', 'waist', true),
    f('hip', 'Hip Circumference', 'lower', 'Body & Leg Circumference', 'hip', true),
    f('thigh', 'Thigh Circumference', 'lower', 'Body & Leg Circumference', 'thigh'),
    f('knee', 'Knee Circumference', 'lower', 'Body & Leg Circumference', 'knee'),
    f('ankle', 'Ankle Circumference', 'lower', 'Body & Leg Circumference', 'ankle'),
  ]),

  // =========================================================================
  // FEMALE MEASUREMENT CHART (6 Categories)
  // =========================================================================
  category('cat_women_headgear', 'Headgear', 'female', 4, [
    f('head_circumference', 'Head circumference', 'upper', 'Headgear', 'head_circumference', true),
  ]),

  category('cat_women_gown', 'Gown', 'female', 5, [
    f('full_length', 'Full length', 'length', 'A. Length Measurements', 'full_length'),
    f('three_quarter_length', 'Three-quarter length', 'length', 'A. Length Measurements', 'three_quarter_length'),
    f('knee_length', 'Knee length', 'length', 'A. Length Measurements', 'knee_length'),
    f('shoulder', 'Shoulder to shoulder (back)', 'upper', 'B. Shoulder Measurement', 'shoulder', true),
    f('short_sleeve_length', 'Short sleeve length', 'length', 'C. Sleeve Length', 'short_sleeve_length'),
    f('three_quarter_sleeve_length', 'Three-quarter sleeve length', 'length', 'C. Sleeve Length', 'three_quarter_sleeve_length'),
    f('long_sleeve_length', 'Long sleeve length', 'length', 'C. Sleeve Length', 'long_sleeve_length'),
    f('short_sleeve_circumference', 'Short sleeve circumference', 'upper', 'D. Sleeve Circumference', 'short_sleeve_circ'),
    f('three_quarter_sleeve_circumference', 'Three-quarter sleeve circumference', 'upper', 'D. Sleeve Circumference', 'three_quarter_sleeve_circ'),
    f('wrist', 'Wrist circumference', 'upper', 'D. Sleeve Circumference', 'wrist'),
    f('bust', 'Bust circumference', 'upper', 'E. Body Circumference', 'bust', true),
    f('waist', 'Waist circumference', 'upper', 'E. Body Circumference', 'waist', true),
    f('hip', 'Hip circumference', 'upper', 'E. Body Circumference', 'hip', true),
    f('shoulder_to_bust', 'Shoulder to bust', 'length', 'F. Bust and Body Position Measurements', 'shoulder_to_bust'),
    f('shoulder_to_under_bust', 'Shoulder to under bust', 'length', 'F. Bust and Body Position Measurements', 'shoulder_to_under_bust'),
    f('shoulder_to_apex', 'Shoulder to apex', 'length', 'F. Bust and Body Position Measurements', 'shoulder_to_apex'),
    f('apex_to_apex', 'Apex to apex', 'upper', 'F. Bust and Body Position Measurements', 'apex_to_apex'),
    f('neck_depth', 'Neck depth', 'upper', 'G. Neck Measurements', 'neck_depth'),
    f('neck_width', 'Neck width', 'upper', 'G. Neck Measurements', 'neck_width'),
    f('bishop_neck_circumference', 'Bishop neck circumference', 'upper', 'G. Neck Measurements', 'bishop_neck'),
    f('off_shoulder_neck_circumference', 'Off-shoulder neck circumference', 'upper', 'G. Neck Measurements', 'off_shoulder_neck'),
  ]),

  category('cat_women_blouse', 'Upper Body – Blouse', 'female', 6, [
    f('blouse_length', 'Blouse length', 'length', 'A. Length Measurements', 'blouse_length', true),
    f('half_length', 'Half length', 'length', 'A. Length Measurements', 'half_length'),
    f('bust', 'Bust circumference', 'upper', 'B. Body Circumference', 'bust', true),
    f('waist', 'Waist circumference', 'upper', 'B. Body Circumference', 'waist', true),
    f('hip', 'Hip circumference', 'upper', 'B. Body Circumference', 'hip'),
    f('shoulder', 'Shoulder to shoulder', 'upper', 'C. Shoulder Measurement', 'shoulder', true),
    f('short_sleeve_length', 'Short sleeve length', 'length', 'D. Sleeve Length', 'short_sleeve_length'),
    f('three_quarter_sleeve_length', 'Three-quarter sleeve length', 'length', 'D. Sleeve Length', 'three_quarter_sleeve_length'),
    f('long_sleeve_length', 'Long sleeve length', 'length', 'D. Sleeve Length', 'long_sleeve_length'),
    f('short_sleeve_circumference', 'Short sleeve circumference', 'upper', 'E. Sleeve Circumference', 'short_sleeve_circ'),
    f('three_quarter_sleeve_circumference', 'Three-quarter sleeve circumference', 'upper', 'E. Sleeve Circumference', 'three_quarter_sleeve_circ'),
    f('long_sleeve_circumference', 'Long sleeve circumference', 'upper', 'E. Sleeve Circumference', 'wrist'),
    f('shoulder_to_under_bust', 'Shoulder to under bust', 'length', 'F. Bust and Body Position Measurements', 'shoulder_to_under_bust'),
    f('under_bust', 'Under bust circumference', 'upper', 'F. Bust and Body Position Measurements', 'under_bust'),
    f('shoulder_to_apex', 'Shoulder to apex', 'length', 'F. Bust and Body Position Measurements', 'shoulder_to_apex'),
    f('apex_to_apex', 'Apex to apex', 'upper', 'F. Bust and Body Position Measurements', 'apex_to_apex'),
    f('bishop_neck_circumference', 'Bishop neck circumference', 'upper', 'G. Neck Measurements', 'bishop_neck'),
    f('off_shoulder_circumference', 'Off-shoulder circumference', 'upper', 'G. Neck Measurements', 'off_shoulder_neck'),
    f('round_neck_depth', 'Round neck depth', 'upper', 'G. Neck Measurements', 'neck_depth'),
    f('round_neck_width', 'Round neck width', 'upper', 'G. Neck Measurements', 'neck_width'),
  ]),

  category('cat_women_english_shirt', 'Upper Body – English Shirt', 'female', 7, [
    f('full_length', 'Full length', 'length', 'A. Length Measurements', 'shirt_full_length'),
    f('half_length', 'Half length', 'length', 'A. Length Measurements', 'half_length'),
    f('shoulder', 'Shoulder to shoulder (back)', 'upper', 'B. Shoulder Measurement', 'shoulder', true),
    f('neck', 'Neck circumference', 'upper', 'C. Neck Measurement', 'neck', true),
    f('short_sleeve_length', 'Short sleeve length', 'length', 'D. Sleeve Length', 'short_sleeve_length'),
    f('three_quarter_sleeve_length', 'Three-quarter sleeve length', 'length', 'D. Sleeve Length', 'three_quarter_sleeve_length'),
    f('long_sleeve_length', 'Long sleeve length', 'length', 'D. Sleeve Length', 'long_sleeve_length'),
    f('short_sleeve_circumference', 'Short sleeve circumference', 'upper', 'E. Sleeve Circumference', 'short_sleeve_circ'),
    f('three_quarter_sleeve_circumference', 'Three-quarter sleeve circumference', 'upper', 'E. Sleeve Circumference', 'three_quarter_sleeve_circ'),
    f('long_sleeve_circumference', 'Long sleeve circumference', 'upper', 'E. Sleeve Circumference', 'wrist'),
    f('waist', 'Waist circumference', 'upper', 'F. Body Circumference', 'waist', true),
    f('hip', 'Hip circumference', 'upper', 'F. Body Circumference', 'hip', true),
  ]),

  category('cat_women_skirt', 'Lower Body – Skirt', 'female', 8, [
    f('full_skirt_length', 'Full skirt length', 'length', 'A. Length Measurements', 'full_skirt_length'),
    f('three_quarter_skirt_length', 'Three-quarter skirt length', 'length', 'A. Length Measurements', 'three_quarter_skirt_length'),
    f('knee_length_skirt', 'Knee-length skirt', 'length', 'A. Length Measurements', 'knee_skirt_length'),
    f('mini_skirt_length', 'Mini skirt length', 'length', 'A. Length Measurements', 'mini_skirt_length'),
    f('waist', 'Waist circumference', 'lower', 'B. Body Circumference', 'waist', true),
    f('hip', 'Hip circumference', 'lower', 'B. Body Circumference', 'hip', true),
  ]),

  category('cat_women_pant', 'Lower Body – Pant', 'female', 9, [
    f('full_pant_length', 'Full pant length', 'length', 'A. Length Measurements', 'pant_length'),
    f('knicker_length', 'Knicker length', 'length', 'A. Length Measurements', 'knicker_length'),
    f('three_quarter_pant_length', 'Three-quarter pant length', 'length', 'A. Length Measurements', 'three_quarter_trouser_length'),
    f('waist', 'Waist circumference', 'lower', 'B. Body Circumference', 'waist', true),
    f('hip', 'Hip circumference', 'lower', 'B. Body Circumference', 'hip', true),
    f('thigh', 'Thigh circumference', 'lower', 'B. Body Circumference', 'thigh'),
    f('knee', 'Knee circumference', 'lower', 'B. Body Circumference', 'knee'),
    f('ankle', 'Ankle circumference', 'lower', 'B. Body Circumference', 'ankle'),
  ]),

  /**
   * Unisex catch-all: empty on purpose so tailors can add custom measurements,
   * and where archived legacy book numbers live cleanly.
   */
  category('cat_unisex_custom', 'Custom / Other', 'unisex', 10),
];

/** Catalogue order; archived garments last so a live one always comes first. */
export function orderedCategories(categories: ReadonlyArray<Category>): Category[] {
  return [...categories].sort(
    (a, b) => Number(Boolean(a.archivedAt)) - Number(Boolean(b.archivedAt)) || a.order - b.order,
  );
}

/**
 * Gender routing: a customer is offered their own gender's categories plus every `unisex`
 * category (Custom / Other). Customers without a gender on file (or `other`) see everything.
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
 * Fresh copies for the mock database so editing or renaming a copy never mutates
 * the frozen standard catalogue in memory.
 */
export function createStandardCategories(): Category[] {
  return STANDARD_CATEGORIES.map((standard) => ({
    ...standard,
    fields: standard.fields.map((field) => ({ ...field })),
  }));
}
