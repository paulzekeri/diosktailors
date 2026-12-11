import type { ReactElement } from 'react';

import { colors } from '@/theme';

export type DiagramId =
  | 'male_upper_body'
  | 'male_headgear'
  | 'male_lower_body'
  | 'female_headgear'
  | 'female_gown'
  | 'female_blouse'
  | 'female_english_shirt'
  | 'female_skirt'
  | 'female_pant';

export interface GuideMeta {
  side: 'left' | 'right';
  labelY: number;
  point: { x: number; y: number };
  guide:
    | { kind: 'band'; x1: number; x2: number; y: number; sag?: number }
    | { kind: 'width'; x1: number; x2: number; y: number }
    | { kind: 'span'; points: ReadonlyArray<{ x: number; y: number }> };
}

export interface DiagramMeta {
  id: DiagramId;
  categoryId: string;
  gender: 'male' | 'female';
  shortTitle: string;
  fullTitle: string;
  subtitle: string;
}

/**
 * 9 bespoke category schematics aligned 1-to-1 with the Nigerian tailoring Measurement Book:
 * - 3 Male categories (Upper Body, Head Gear, Lower Body)
 * - 6 Female categories (Headgear, Gown, Blouse, English Shirt, Skirt, Pant)
 */
export const DIAGRAM_CATALOG: ReadonlyArray<DiagramMeta> = [
  // Men (3)
  {
    id: 'male_upper_body',
    categoryId: 'cat_men_upper_body',
    gender: 'male',
    shortTitle: 'Upper Body',
    fullTitle: "Men's Upper Body Measurements",
    subtitle: 'Torso lengths, Agbada & shirt sleeves, chest, tummy, waist & collars',
  },
  {
    id: 'male_headgear',
    categoryId: 'cat_men_headgear',
    gender: 'male',
    shortTitle: 'Head Gear',
    fullTitle: "Men's Head Gear Measurements",
    subtitle: 'Traditional Fila / Kufi cap head circumference around forehead & crown',
  },
  {
    id: 'male_lower_body',
    categoryId: 'cat_men_lower_body',
    gender: 'male',
    shortTitle: 'Lower Body',
    fullTitle: "Men's Lower Body Measurements",
    subtitle: 'Pant, knicker & 3/4 trouser lengths plus crotch, waist, hip, thigh, knee & ankle',
  },
  // Women (6)
  {
    id: 'female_headgear',
    categoryId: 'cat_women_headgear',
    gender: 'female',
    shortTitle: 'Headgear',
    fullTitle: 'Female Headgear',
    subtitle: 'Gele & head-tie circumference around brow line and crown',
  },
  {
    id: 'female_gown',
    categoryId: 'cat_women_gown',
    gender: 'female',
    shortTitle: 'Gown',
    fullTitle: 'Female Gown',
    subtitle: 'Full/3-4/knee hems, sleeves, bust positions, bishop & off-shoulder necks',
  },
  {
    id: 'female_blouse',
    categoryId: 'cat_women_blouse',
    gender: 'female',
    shortTitle: 'Blouse',
    fullTitle: 'Upper Body – Blouse',
    subtitle: 'Blouse & half length, bust/under-bust/apex points, sleeves & necklines',
  },
  {
    id: 'female_english_shirt',
    categoryId: 'cat_women_english_shirt',
    gender: 'female',
    shortTitle: 'English Shirt',
    fullTitle: 'Upper Body – English Shirt',
    subtitle: 'Full/half shirt length, collar neck, shoulders, sleeves & waist/hip',
  },
  {
    id: 'female_skirt',
    categoryId: 'cat_women_skirt',
    gender: 'female',
    shortTitle: 'Skirt',
    fullTitle: 'Lower Body – Skirt',
    subtitle: 'Full, three-quarter, knee & mini skirt hem lines with waist & hip',
  },
  {
    id: 'female_pant',
    categoryId: 'cat_women_pant',
    gender: 'female',
    shortTitle: 'Pant',
    fullTitle: 'Lower Body – Pant',
    subtitle: 'Full, knicker & three-quarter pant lengths with waist, hip, thigh, knee & ankle',
  },
];

export const CATEGORY_TO_DIAGRAM: Record<string, DiagramId> = Object.fromEntries(
  DIAGRAM_CATALOG.map((entry) => [entry.categoryId, entry.id]),
);

/** Plain-English guidance per bodyAnchor so anyone knows exactly where to place the tape. */
export const ANCHOR_HELP: Record<string, string> = {
  // Head
  head_circumference:
    'Wrap the tape snugly around the forehead, just above the eyebrows and ears, passing around the widest back of the head.',
  // Men's & Shared Upper Body
  shoulder_to_waist:
    'Measure straight down the front from the shoulder-neck point over the chest to the natural waistline.',
  shoulder_to_middle_finger:
    'With arm relaxed straight at the side, measure from the shoulder tip down to the tip of the middle finger.',
  shoulder_to_knee:
    'Measure vertically from the shoulder-neck point straight down to the center of the kneecap (great for knee-length kaftans).',
  shoulder_to_shin:
    'Measure from the shoulder-neck point straight down to mid-shin for a three-quarter senator or tunic.',
  full_length:
    'Measure straight down from the highest shoulder point near the neck to the ankle or desired full garment hem.',
  suit_length:
    'Measure from the base of the back neck/shoulder straight down past the seat to where the suit jacket finishes.',
  shoulder:
    'Measure horizontally across the back from the outer bone of the left shoulder to the outer bone of the right shoulder.',
  across_back:
    'Measure across the upper back from one armhole crease to the other, about 5 inches below the neck.',
  across_chest:
    'Measure horizontally across the front chest from one armhole crease to the other.',
  chest:
    'Wrap the tape level under the armpits around the fullest part of the chest, keeping two fingers of ease.',
  tummy:
    'Wrap horizontally around the fullest forward curve of the stomach / belly area.',
  shoulder_to_navel:
    'Measure straight down from the shoulder-neck point directly to the navel (belly button) level.',
  waist:
    'Wrap level around the natural waistline where trousers or skirts sit comfortably.',
  shirt_length:
    'Measure from the shoulder-neck point down past the waist to the shirt hem.',
  short_sleeve_length:
    'Measure from the outer shoulder bone down the upper arm to just above the elbow.',
  three_quarter_sleeve_length:
    'Measure from the outer shoulder bone down past a slightly bent elbow to mid-forearm.',
  long_sleeve_length:
    'Measure from the outer shoulder bone along a slightly bent elbow all the way to the wrist bone.',
  short_sleeve_circ:
    'Wrap around the bicep/arm right where the short sleeve hem sits.',
  three_quarter_sleeve_circ:
    'Wrap around the forearm right where the three-quarter sleeve opening sits.',
  wrist:
    'Wrap around the wrist bone (or desired cuff opening) with room for comfort.',
  shirt_neck:
    'Wrap comfortably around the base of the neck where a buttoned English shirt collar sits.',
  traditional_neck:
    'Wrap slightly looser around the collar base for round/senator traditional necklines.',
  agbada_sleeve_length:
    'Measure from the center back neck over the shoulder and down the arm to the wide Agbada wing tip.',
  waistcoat_length:
    'Measure from the shoulder-neck point down to the angled front hem of a waistcoat just below the waist.',
  across_chest_length:
    'Measure vertically from the shoulder seam down to the across-chest line above the chest.',

  // Lower Body (Men & Women)
  pant_length:
    'Measure down the outer leg from the waistband straight to the shoe/ankle hem.',
  knicker_length:
    'Measure down the outer leg from the waist to just above or at the knee for shorts / knickers.',
  three_quarter_trouser_length:
    'Measure down the outer leg from the waist past the knee to mid-calf.',
  crotch:
    'Pass the tape from the center front waistband underneath through the legs up to the center back waistband.',
  hip:
    'With feet together, wrap level around the widest part of the hips and seat.',
  thigh:
    'Wrap around the fullest upper part of the thigh, right below the seat.',
  knee:
    'Wrap straight around the leg across the center of the kneecap.',
  ankle:
    'Wrap around the ankle bone (or desired trouser hem opening).',

  // Female Upper / Gown / Blouse / Skirt specifics
  three_quarter_length:
    'Measure from the shoulder-neck point down to mid-calf for a three-quarter gown.',
  knee_length:
    'Measure from the shoulder-neck point down to the kneecap level.',
  bust:
    'Wrap level across the fullest part of the bust and around the shoulder blades.',
  under_bust:
    'Wrap snugly around the ribcage directly underneath the bust line.',
  shoulder_to_bust:
    'Measure from the top shoulder point down to the fullest central line of the bust.',
  shoulder_to_under_bust:
    'Measure from the top shoulder point over the bust down to directly beneath the bust.',
  shoulder_to_apex:
    'Measure from the shoulder-neck point directly to the highest peak (apex) of the bust.',
  apex_to_apex:
    'Measure horizontally across the front between the left and right bust peaks (nipple-to-nipple).',
  neck_depth:
    'Measure vertically down from the hollow between the collarbones to how low the neckline drops.',
  neck_width:
    'Measure horizontally across the collarbone from the left edge of the neckline to the right edge.',
  bishop_neck:
    'Wrap closely around the upper neck base where a high Bishop / stand collar closes.',
  off_shoulder_neck:
    'Wrap horizontally around the upper arms and across the upper chest/back at off-shoulder level.',
  blouse_length:
    'Measure from the shoulder-neck point down past the waist to where the blouse or peplum ends.',
  half_length:
    'Measure from the shoulder-neck point over the bust straight down to the narrowest natural waistline.',
  shirt_full_length:
    'Measure from the shoulder-neck point down past the waist to the English shirt bottom hem.',
  neck:
    'Wrap comfortably around the base of the neck where a structured shirt collar closes.',
  full_skirt_length:
    'Measure from the waist down the side to the ankles or floor for a full-length skirt.',
  three_quarter_skirt_length:
    'Measure from the waist down the side to mid-calf for a three-quarter skirt.',
  knee_skirt_length:
    'Measure from the waist down the side to the kneecap level.',
  mini_skirt_length:
    'Measure from the waist down the side to mid-thigh for a mini skirt.',
};

// =============================================================================
// GUIDE ANCHOR COORDINATES (canvas 380 x 500, figure centered at x = 190)
// =============================================================================

const MALE_UPPER_GUIDES: Record<string, GuideMeta> = {
  shirt_neck: {
    side: 'left',
    labelY: 56,
    point: { x: 176, y: 74 },
    guide: { kind: 'band', x1: 174, x2: 206, y: 74, sag: 5 },
  },
  shoulder: {
    side: 'left',
    labelY: 82,
    point: { x: 136, y: 92 },
    guide: { kind: 'width', x1: 136, x2: 244, y: 92 },
  },
  across_chest: {
    side: 'left',
    labelY: 110,
    point: { x: 152, y: 112 },
    guide: { kind: 'width', x1: 152, x2: 228, y: 112 },
  },
  chest: {
    side: 'left',
    labelY: 138,
    point: { x: 146, y: 126 },
    guide: { kind: 'band', x1: 146, x2: 234, y: 126, sag: 6 },
  },
  tummy: {
    side: 'left',
    labelY: 166,
    point: { x: 151, y: 154 },
    guide: { kind: 'band', x1: 151, x2: 229, y: 154, sag: 6 },
  },
  waist: {
    side: 'left',
    labelY: 194,
    point: { x: 152, y: 178 },
    guide: { kind: 'band', x1: 152, x2: 228, y: 178, sag: 5 },
  },
  short_sleeve_length: {
    side: 'left',
    labelY: 222,
    point: { x: 125, y: 116 },
    guide: { kind: 'span', points: [{ x: 134, y: 92 }, { x: 125, y: 136 }] },
  },
  short_sleeve_circ: {
    side: 'left',
    labelY: 250,
    point: { x: 122, y: 136 },
    guide: { kind: 'band', x1: 118, x2: 136, y: 136, sag: 3 },
  },
  three_quarter_sleeve_length: {
    side: 'left',
    labelY: 278,
    point: { x: 119, y: 156 },
    guide: { kind: 'span', points: [{ x: 134, y: 92 }, { x: 122, y: 144 }, { x: 117, y: 174 }] },
  },
  three_quarter_sleeve_circ: {
    side: 'left',
    labelY: 306,
    point: { x: 116, y: 174 },
    guide: { kind: 'band', x1: 112, x2: 126, y: 174, sag: 3 },
  },
  long_sleeve_length: {
    side: 'left',
    labelY: 334,
    point: { x: 111, y: 194 },
    guide: { kind: 'span', points: [{ x: 134, y: 92 }, { x: 120, y: 148 }, { x: 109, y: 214 }] },
  },
  wrist: {
    side: 'left',
    labelY: 362,
    point: { x: 109, y: 214 },
    guide: { kind: 'band', x1: 106, x2: 119, y: 214, sag: 2 },
  },

  // Right column (13)
  traditional_neck: {
    side: 'right',
    labelY: 42,
    point: { x: 205, y: 78 },
    guide: { kind: 'band', x1: 172, x2: 208, y: 78, sag: 6 },
  },
  across_back: {
    side: 'right',
    labelY: 70,
    point: { x: 230, y: 102 },
    guide: { kind: 'width', x1: 150, x2: 230, y: 102 },
  },
  across_chest_length: {
    side: 'right',
    labelY: 98,
    point: { x: 206, y: 104 },
    guide: { kind: 'span', points: [{ x: 206, y: 84 }, { x: 206, y: 112 }] },
  },
  agbada_sleeve_length: {
    side: 'right',
    labelY: 126,
    point: { x: 262, y: 152 },
    guide: { kind: 'span', points: [{ x: 190, y: 76 }, { x: 244, y: 92 }, { x: 262, y: 186 }] },
  },
  shoulder_to_waist: {
    side: 'right',
    labelY: 154,
    point: { x: 198, y: 162 },
    guide: { kind: 'span', points: [{ x: 198, y: 84 }, { x: 198, y: 178 }] },
  },
  shoulder_to_navel: {
    side: 'right',
    labelY: 182,
    point: { x: 190, y: 172 },
    guide: { kind: 'span', points: [{ x: 190, y: 84 }, { x: 190, y: 174 }] },
  },
  waistcoat_length: {
    side: 'right',
    labelY: 210,
    point: { x: 210, y: 188 },
    guide: { kind: 'span', points: [{ x: 210, y: 84 }, { x: 210, y: 194 }] },
  },
  shirt_length: {
    side: 'right',
    labelY: 238,
    point: { x: 220, y: 208 },
    guide: { kind: 'span', points: [{ x: 218, y: 84 }, { x: 218, y: 216 }] },
  },
  suit_length: {
    side: 'right',
    labelY: 266,
    point: { x: 226, y: 224 },
    guide: { kind: 'span', points: [{ x: 226, y: 84 }, { x: 226, y: 232 }] },
  },
  shoulder_to_middle_finger: {
    side: 'right',
    labelY: 294,
    point: { x: 270, y: 232 },
    guide: { kind: 'span', points: [{ x: 244, y: 92 }, { x: 262, y: 164 }, { x: 272, y: 242 }] },
  },
  shoulder_to_knee: {
    side: 'right',
    labelY: 344,
    point: { x: 236, y: 316 },
    guide: { kind: 'span', points: [{ x: 214, y: 84 }, { x: 236, y: 208 }, { x: 230, y: 326 }] },
  },
  shoulder_to_shin: {
    side: 'right',
    labelY: 394,
    point: { x: 232, y: 368 },
    guide: { kind: 'span', points: [{ x: 218, y: 84 }, { x: 240, y: 208 }, { x: 228, y: 374 }] },
  },
  full_length: {
    side: 'right',
    labelY: 444,
    point: { x: 228, y: 428 },
    guide: { kind: 'span', points: [{ x: 224, y: 84 }, { x: 246, y: 208 }, { x: 224, y: 432 }] },
  },
};

const MALE_HEADGEAR_GUIDES: Record<string, GuideMeta> = {
  head_circumference: {
    side: 'right',
    labelY: 192,
    point: { x: 244, y: 192 },
    guide: { kind: 'band', x1: 136, x2: 244, y: 192, sag: 14 },
  },
};

const MALE_LOWER_GUIDES: Record<string, GuideMeta> = {
  waist: {
    side: 'left',
    labelY: 72,
    point: { x: 144, y: 74 },
    guide: { kind: 'band', x1: 144, x2: 236, y: 74, sag: 7 },
  },
  thigh: {
    side: 'left',
    labelY: 204,
    point: { x: 138, y: 204 },
    guide: { kind: 'band', x1: 138, x2: 184, y: 204, sag: 5 },
  },
  knee: {
    side: 'left',
    labelY: 304,
    point: { x: 146, y: 304 },
    guide: { kind: 'band', x1: 146, x2: 180, y: 304, sag: 4 },
  },
  ankle: {
    side: 'left',
    labelY: 436,
    point: { x: 150, y: 436 },
    guide: { kind: 'band', x1: 150, x2: 176, y: 436, sag: 4 },
  },
  hip: {
    side: 'right',
    labelY: 126,
    point: { x: 244, y: 126 },
    guide: { kind: 'band', x1: 136, x2: 244, y: 126, sag: 9 },
  },
  crotch: {
    side: 'right',
    labelY: 174,
    point: { x: 190, y: 164 },
    guide: { kind: 'span', points: [{ x: 190, y: 74 }, { x: 190, y: 174 }] },
  },
  knicker_length: {
    side: 'right',
    labelY: 256,
    point: { x: 242, y: 256 },
    guide: { kind: 'span', points: [{ x: 242, y: 74 }, { x: 242, y: 266 }] },
  },
  three_quarter_trouser_length: {
    side: 'right',
    labelY: 344,
    point: { x: 250, y: 344 },
    guide: { kind: 'span', points: [{ x: 250, y: 74 }, { x: 250, y: 356 }] },
  },
  pant_length: {
    side: 'right',
    labelY: 430,
    point: { x: 258, y: 430 },
    guide: { kind: 'span', points: [{ x: 258, y: 74 }, { x: 258, y: 436 }] },
  },
};

const FEMALE_HEADGEAR_GUIDES: Record<string, GuideMeta> = {
  head_circumference: {
    side: 'right',
    labelY: 204,
    point: { x: 242, y: 204 },
    guide: { kind: 'band', x1: 138, x2: 242, y: 204, sag: 14 },
  },
};

const FEMALE_GOWN_GUIDES: Record<string, GuideMeta> = {
  // Left (10)
  bishop_neck: {
    side: 'left',
    labelY: 54,
    point: { x: 178, y: 68 },
    guide: { kind: 'band', x1: 178, x2: 202, y: 68, sag: 4 },
  },
  off_shoulder_neck: {
    side: 'left',
    labelY: 94,
    point: { x: 140, y: 102 },
    guide: { kind: 'band', x1: 140, x2: 240, y: 102, sag: 6 },
  },
  short_sleeve_length: {
    side: 'left',
    labelY: 130,
    point: { x: 136, y: 120 },
    guide: { kind: 'span', points: [{ x: 146, y: 94 }, { x: 134, y: 134 }] },
  },
  short_sleeve_circ: {
    side: 'left',
    labelY: 158,
    point: { x: 133, y: 134 },
    guide: { kind: 'band', x1: 129, x2: 145, y: 134, sag: 3 },
  },
  bust: {
    side: 'left',
    labelY: 186,
    point: { x: 152, y: 132 },
    guide: { kind: 'band', x1: 152, x2: 228, y: 132, sag: 7 },
  },
  waist: {
    side: 'left',
    labelY: 214,
    point: { x: 162, y: 174 },
    guide: { kind: 'band', x1: 162, x2: 218, y: 174, sag: 5 },
  },
  three_quarter_sleeve_length: {
    side: 'left',
    labelY: 246,
    point: { x: 127, y: 162 },
    guide: { kind: 'span', points: [{ x: 146, y: 94 }, { x: 132, y: 148 }, { x: 124, y: 176 }] },
  },
  three_quarter_sleeve_circ: {
    side: 'left',
    labelY: 274,
    point: { x: 124, y: 176 },
    guide: { kind: 'band', x1: 120, x2: 133, y: 176, sag: 3 },
  },
  wrist: {
    side: 'left',
    labelY: 304,
    point: { x: 118, y: 214 },
    guide: { kind: 'band', x1: 116, x2: 126, y: 214, sag: 2 },
  },
  hip: {
    side: 'left',
    labelY: 334,
    point: { x: 144, y: 214 },
    guide: { kind: 'band', x1: 144, x2: 236, y: 214, sag: 8 },
  },

  // Right (11)
  neck_width: {
    side: 'right',
    labelY: 46,
    point: { x: 204, y: 78 },
    guide: { kind: 'width', x1: 174, x2: 206, y: 78 },
  },
  neck_depth: {
    side: 'right',
    labelY: 74,
    point: { x: 190, y: 92 },
    guide: { kind: 'span', points: [{ x: 190, y: 78 }, { x: 190, y: 100 }] },
  },
  shoulder: {
    side: 'right',
    labelY: 102,
    point: { x: 234, y: 94 },
    guide: { kind: 'width', x1: 146, x2: 234, y: 94 },
  },
  shoulder_to_apex: {
    side: 'right',
    labelY: 130,
    point: { x: 205, y: 128 },
    guide: { kind: 'span', points: [{ x: 204, y: 84 }, { x: 205, y: 132 }] },
  },
  apex_to_apex: {
    side: 'right',
    labelY: 158,
    point: { x: 205, y: 134 },
    guide: { kind: 'width', x1: 175, x2: 205, y: 134 },
  },
  shoulder_to_bust: {
    side: 'right',
    labelY: 186,
    point: { x: 214, y: 132 },
    guide: { kind: 'span', points: [{ x: 214, y: 84 }, { x: 214, y: 132 }] },
  },
  shoulder_to_under_bust: {
    side: 'right',
    labelY: 214,
    point: { x: 218, y: 150 },
    guide: { kind: 'span', points: [{ x: 218, y: 84 }, { x: 218, y: 150 }] },
  },
  long_sleeve_length: {
    side: 'right',
    labelY: 246,
    point: { x: 256, y: 196 },
    guide: { kind: 'span', points: [{ x: 234, y: 94 }, { x: 248, y: 152 }, { x: 260, y: 214 }] },
  },
  knee_length: {
    side: 'right',
    labelY: 312,
    point: { x: 236, y: 318 },
    guide: { kind: 'span', points: [{ x: 210, y: 84 }, { x: 236, y: 214 }, { x: 236, y: 320 }] },
  },
  three_quarter_length: {
    side: 'right',
    labelY: 376,
    point: { x: 244, y: 374 },
    guide: { kind: 'span', points: [{ x: 216, y: 84 }, { x: 244, y: 214 }, { x: 244, y: 376 }] },
  },
  full_length: {
    side: 'right',
    labelY: 438,
    point: { x: 252, y: 444 },
    guide: { kind: 'span', points: [{ x: 222, y: 84 }, { x: 252, y: 214 }, { x: 252, y: 448 }] },
  },
};

const FEMALE_BLOUSE_GUIDES: Record<string, GuideMeta> = {
  // Left (10)
  bishop_neck: {
    side: 'left',
    labelY: 62,
    point: { x: 168, y: 74 },
    guide: { kind: 'band', x1: 168, x2: 212, y: 74, sag: 6 },
  },
  off_shoulder_neck: {
    side: 'left',
    labelY: 108,
    point: { x: 112, y: 122 },
    guide: { kind: 'band', x1: 112, x2: 268, y: 122, sag: 10 },
  },
  bust: {
    side: 'left',
    labelY: 162,
    point: { x: 132, y: 196 },
    guide: { kind: 'band', x1: 132, x2: 248, y: 196, sag: 10 },
  },
  under_bust: {
    side: 'left',
    labelY: 204,
    point: { x: 138, y: 228 },
    guide: { kind: 'band', x1: 138, x2: 242, y: 228, sag: 8 },
  },
  waist: {
    side: 'left',
    labelY: 248,
    point: { x: 146, y: 274 },
    guide: { kind: 'band', x1: 146, x2: 234, y: 274, sag: 7 },
  },
  hip: {
    side: 'left',
    labelY: 294,
    point: { x: 130, y: 342 },
    guide: { kind: 'band', x1: 130, x2: 250, y: 342, sag: 9 },
  },
  short_sleeve_length: {
    side: 'left',
    labelY: 336,
    point: { x: 110, y: 166 },
    guide: { kind: 'span', points: [{ x: 122, y: 108 }, { x: 108, y: 190 }] },
  },
  short_sleeve_circ: {
    side: 'left',
    labelY: 368,
    point: { x: 106, y: 190 },
    guide: { kind: 'band', x1: 102, x2: 124, y: 190, sag: 4 },
  },
  three_quarter_sleeve_length: {
    side: 'left',
    labelY: 400,
    point: { x: 100, y: 242 },
    guide: { kind: 'span', points: [{ x: 122, y: 108 }, { x: 96, y: 276 }] },
  },
  three_quarter_sleeve_circ: {
    side: 'left',
    labelY: 432,
    point: { x: 96, y: 276 },
    guide: { kind: 'band', x1: 92, x2: 114, y: 276, sag: 4 },
  },

  // Right (10)
  neck_width: {
    side: 'right',
    labelY: 62,
    point: { x: 214, y: 86 },
    guide: { kind: 'width', x1: 166, x2: 214, y: 86 },
  },
  neck_depth: {
    side: 'right',
    labelY: 96,
    point: { x: 190, y: 116 },
    guide: { kind: 'span', points: [{ x: 190, y: 86 }, { x: 190, y: 128 }] },
  },
  shoulder: {
    side: 'right',
    labelY: 130,
    point: { x: 258, y: 108 },
    guide: { kind: 'width', x1: 122, x2: 258, y: 108 },
  },
  shoulder_to_apex: {
    side: 'right',
    labelY: 168,
    point: { x: 214, y: 194 },
    guide: { kind: 'span', points: [{ x: 212, y: 94 }, { x: 214, y: 196 }] },
  },
  apex_to_apex: {
    side: 'right',
    labelY: 204,
    point: { x: 214, y: 196 },
    guide: { kind: 'width', x1: 166, x2: 214, y: 196 },
  },
  shoulder_to_under_bust: {
    side: 'right',
    labelY: 240,
    point: { x: 226, y: 228 },
    guide: { kind: 'span', points: [{ x: 224, y: 94 }, { x: 226, y: 228 }] },
  },
  half_length: {
    side: 'right',
    labelY: 278,
    point: { x: 234, y: 274 },
    guide: { kind: 'span', points: [{ x: 234, y: 94 }, { x: 234, y: 274 }] },
  },
  blouse_length: {
    side: 'right',
    labelY: 332,
    point: { x: 248, y: 342 },
    guide: { kind: 'span', points: [{ x: 244, y: 94 }, { x: 248, y: 346 }] },
  },
  long_sleeve_length: {
    side: 'right',
    labelY: 382,
    point: { x: 282, y: 288 },
    guide: { kind: 'span', points: [{ x: 258, y: 108 }, { x: 292, y: 356 }] },
  },
  wrist: {
    side: 'right',
    labelY: 424,
    point: { x: 286, y: 356 },
    guide: { kind: 'band', x1: 276, x2: 294, y: 356, sag: 4 },
  },
};

const FEMALE_ENGLISH_SHIRT_GUIDES: Record<string, GuideMeta> = {
  // Left (6)
  neck: {
    side: 'left',
    labelY: 74,
    point: { x: 166, y: 78 },
    guide: { kind: 'band', x1: 166, x2: 214, y: 78, sag: 7 },
  },
  short_sleeve_length: {
    side: 'left',
    labelY: 142,
    point: { x: 112, y: 162 },
    guide: { kind: 'span', points: [{ x: 122, y: 108 }, { x: 108, y: 192 }] },
  },
  short_sleeve_circ: {
    side: 'left',
    labelY: 186,
    point: { x: 108, y: 192 },
    guide: { kind: 'band', x1: 102, x2: 126, y: 192, sag: 4 },
  },
  three_quarter_sleeve_length: {
    side: 'left',
    labelY: 238,
    point: { x: 100, y: 250 },
    guide: { kind: 'span', points: [{ x: 122, y: 108 }, { x: 96, y: 276 }] },
  },
  three_quarter_sleeve_circ: {
    side: 'left',
    labelY: 284,
    point: { x: 96, y: 276 },
    guide: { kind: 'band', x1: 92, x2: 114, y: 276, sag: 4 },
  },
  wrist: {
    side: 'left',
    labelY: 348,
    point: { x: 90, y: 356 },
    guide: { kind: 'band', x1: 86, x2: 104, y: 356, sag: 4 },
  },

  // Right (6)
  shoulder: {
    side: 'right',
    labelY: 100,
    point: { x: 258, y: 108 },
    guide: { kind: 'width', x1: 122, x2: 258, y: 108 },
  },
  long_sleeve_length: {
    side: 'right',
    labelY: 166,
    point: { x: 280, y: 236 },
    guide: { kind: 'span', points: [{ x: 258, y: 108 }, { x: 292, y: 356 }] },
  },
  waist: {
    side: 'right',
    labelY: 244,
    point: { x: 236, y: 266 },
    guide: { kind: 'band', x1: 144, x2: 236, y: 266, sag: 8 },
  },
  half_length: {
    side: 'right',
    labelY: 282,
    point: { x: 218, y: 266 },
    guide: { kind: 'span', points: [{ x: 218, y: 90 }, { x: 218, y: 266 }] },
  },
  hip: {
    side: 'right',
    labelY: 332,
    point: { x: 248, y: 346 },
    guide: { kind: 'band', x1: 132, x2: 248, y: 346, sag: 9 },
  },
  shirt_full_length: {
    side: 'right',
    labelY: 384,
    point: { x: 238, y: 368 },
    guide: { kind: 'span', points: [{ x: 236, y: 90 }, { x: 236, y: 374 }] },
  },
};

const FEMALE_SKIRT_GUIDES: Record<string, GuideMeta> = {
  // Left (2)
  waist: {
    side: 'left',
    labelY: 74,
    point: { x: 146, y: 74 },
    guide: { kind: 'band', x1: 146, x2: 234, y: 74, sag: 7 },
  },
  hip: {
    side: 'left',
    labelY: 144,
    point: { x: 128, y: 144 },
    guide: { kind: 'band', x1: 128, x2: 252, y: 144, sag: 9 },
  },

  // Right (4)
  mini_skirt_length: {
    side: 'right',
    labelY: 204,
    point: { x: 248, y: 204 },
    guide: { kind: 'span', points: [{ x: 248, y: 74 }, { x: 248, y: 212 }] },
  },
  knee_skirt_length: {
    side: 'right',
    labelY: 274,
    point: { x: 254, y: 274 },
    guide: { kind: 'span', points: [{ x: 254, y: 74 }, { x: 254, y: 282 }] },
  },
  three_quarter_skirt_length: {
    side: 'right',
    labelY: 356,
    point: { x: 260, y: 356 },
    guide: { kind: 'span', points: [{ x: 260, y: 74 }, { x: 260, y: 364 }] },
  },
  full_skirt_length: {
    side: 'right',
    labelY: 438,
    point: { x: 266, y: 438 },
    guide: { kind: 'span', points: [{ x: 266, y: 74 }, { x: 266, y: 446 }] },
  },
};

const FEMALE_PANT_GUIDES: Record<string, GuideMeta> = {
  // Left (5)
  waist: {
    side: 'left',
    labelY: 74,
    point: { x: 148, y: 74 },
    guide: { kind: 'band', x1: 148, x2: 232, y: 74, sag: 7 },
  },
  hip: {
    side: 'left',
    labelY: 134,
    point: { x: 128, y: 134 },
    guide: { kind: 'band', x1: 128, x2: 252, y: 134, sag: 9 },
  },
  thigh: {
    side: 'left',
    labelY: 206,
    point: { x: 136, y: 206 },
    guide: { kind: 'band', x1: 136, x2: 184, y: 206, sag: 5 },
  },
  knee: {
    side: 'left',
    labelY: 304,
    point: { x: 148, y: 304 },
    guide: { kind: 'band', x1: 148, x2: 178, y: 304, sag: 4 },
  },
  ankle: {
    side: 'left',
    labelY: 436,
    point: { x: 152, y: 436 },
    guide: { kind: 'band', x1: 152, x2: 174, y: 436, sag: 3 },
  },

  // Right (3)
  knicker_length: {
    side: 'right',
    labelY: 252,
    point: { x: 248, y: 252 },
    guide: { kind: 'span', points: [{ x: 248, y: 74 }, { x: 248, y: 264 }] },
  },
  three_quarter_trouser_length: {
    side: 'right',
    labelY: 344,
    point: { x: 254, y: 344 },
    guide: { kind: 'span', points: [{ x: 254, y: 74 }, { x: 254, y: 356 }] },
  },
  pant_length: {
    side: 'right',
    labelY: 430,
    point: { x: 260, y: 430 },
    guide: { kind: 'span', points: [{ x: 260, y: 74 }, { x: 260, y: 438 }] },
  },
};

export const DIAGRAM_GUIDES: Record<DiagramId, Record<string, GuideMeta>> = {
  male_upper_body: MALE_UPPER_GUIDES,
  male_headgear: MALE_HEADGEAR_GUIDES,
  male_lower_body: MALE_LOWER_GUIDES,
  female_headgear: FEMALE_HEADGEAR_GUIDES,
  female_gown: FEMALE_GOWN_GUIDES,
  female_blouse: FEMALE_BLOUSE_GUIDES,
  female_english_shirt: FEMALE_ENGLISH_SHIRT_GUIDES,
  female_skirt: FEMALE_SKIRT_GUIDES,
  female_pant: FEMALE_PANT_GUIDES,
};

// =============================================================================
// SVG ILLUSTRATIONS (9 Tailoring Garment & Anatomical Drawings)
// =============================================================================

function MaleUpperBodySvg() {
  return (
    <g aria-hidden="true">
      {/* Head */}
      <path
        d="M174 42 C174 28 181 22 190 22 C199 22 206 28 206 42 C206 54 200 62 190 63 C180 62 174 54 174 42 Z"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.5}
      />
      {/* Subtle Agbada outer drape silhouette on right side for Agbada Sleeve reference */}
      <path
        d="M190 76 L246 92 L264 188 L232 194 L232 232"
        fill="none"
        stroke={colors.borderStrong}
        strokeWidth={1}
        strokeDasharray="3 3"
      />
      {/* Male upper body / torso */}
      <path
        d="M176 61 L174 78 L134 92 C139 108 144 116 146 126 C148 142 150 156 152 178 C151 190 148 202 146 218 C146 226 164 232 190 232 C216 232 234 226 234 218 C232 202 229 190 228 178 C230 156 232 142 234 126 C236 116 241 108 246 92 L206 78 L204 61"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      {/* Left arm (with short, 3/4, wrist sleeve markers) */}
      <path
        d="M134 92 L124 136 L116 174 L109 214 L105 236 C107 240 113 239 115 234 L119 214 L128 174 L136 136 L145 112"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      {/* Right arm */}
      <path
        d="M246 92 L256 136 L264 174 L271 214 L275 236 C273 240 267 239 265 234 L261 214 L252 174 L244 136 L235 112"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      {/* Lower-body length guide legs (knee, shin 3/4, ankle full length) */}
      <path
        d="M148 220 C145 268 148 296 153 326 C151 352 152 380 158 432 L152 448 C152 452 162 452 168 448 L170 432 C172 382 174 352 175 326 C178 286 184 252 190 232 C196 252 202 286 205 326 C206 352 208 382 210 432 L212 448 C218 452 228 452 228 448 L222 432 C228 380 229 352 227 326 C232 296 235 268 232 220"
        fill="none"
        stroke={colors.inkSubtle}
        strokeWidth={1.1}
        strokeDasharray="3 3"
      />
      {/* Garment landmarks: shirt placket, waistcoat V, suit hem, knee & shin ticks */}
      <path d="M174 78 L190 90 L206 78" fill="none" stroke={colors.inkMuted} strokeWidth={1.1} />
      <line x1={190} y1={90} x2={190} y2={216} stroke={colors.borderStrong} strokeWidth={0.9} strokeDasharray="2 3" />
      <path d="M150 216 Q190 220 230 216" fill="none" stroke={colors.inkMuted} strokeWidth={0.9} strokeDasharray="3 2" />
      <path d="M148 232 Q190 238 232 232" fill="none" stroke={colors.inkSubtle} strokeWidth={0.9} strokeDasharray="2 2" />
      <line x1={154} y1={326} x2={226} y2={326} stroke={colors.borderStrong} strokeWidth={0.8} strokeDasharray="2 3" />
      <line x1={154} y1={374} x2={226} y2={374} stroke={colors.borderStrong} strokeWidth={0.8} strokeDasharray="2 3" />
    </g>
  );
}

function MaleHeadGearSvg() {
  return (
    <g aria-hidden="true">
      {/* Shoulders base */}
      <path
        d="M112 390 Q138 352 162 342 L164 294 L216 294 L218 342 Q242 352 268 390"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      {/* Ears */}
      <path d="M132 212 C121 212 121 248 134 250" fill={colors.surface} stroke={colors.ink} strokeWidth={1.5} />
      <path d="M248 212 C259 212 259 248 246 250" fill={colors.surface} stroke={colors.ink} strokeWidth={1.5} />
      {/* Face & jaw */}
      <path
        d="M134 192 C132 238 144 278 164 296 C174 304 206 304 216 296 C236 278 248 238 246 192"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.6}
      />
      {/* Subtle brows, nose bridge & beard contour */}
      <path d="M156 212 Q168 206 180 212 M200 212 Q212 206 224 212" fill="none" stroke={colors.inkSubtle} strokeWidth={1.2} strokeLinecap="round" />
      <path d="M190 214 L188 246 Q190 250 195 247" fill="none" stroke={colors.inkSubtle} strokeWidth={1.1} strokeLinecap="round" />
      <path d="M174 268 Q190 274 206 268" fill="none" stroke={colors.inkSubtle} strokeWidth={1.1} strokeLinecap="round" />
      {/* Traditional Nigerian Fila / Kufi Cap */}
      <path
        d="M134 192 C133 142 146 112 190 112 C234 112 247 142 246 192 C222 184 158 184 134 192 Z"
        fill={colors.primaryTint}
        stroke={colors.ink}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      {/* Cap embroidered band & top seam */}
      <path d="M135 174 Q190 166 245 174" fill="none" stroke={colors.inkMuted} strokeWidth={1.1} strokeDasharray="3 2" />
      <path d="M150 138 Q190 130 230 138" fill="none" stroke={colors.inkSubtle} strokeWidth={1} />
    </g>
  );
}

function MaleLowerBodySvg() {
  return (
    <g aria-hidden="true">
      {/* Tailored Trousers silhouette */}
      <path
        d="M144 68 L236 68 L244 126 C246 164 240 202 232 266 L224 356 L216 436 L194 436 L194 176 L186 176 L186 436 L164 436 L156 356 L148 266 C140 202 134 164 136 126 Z"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      {/* Waistband, belt loops, fly & pockets */}
      <path d="M144 80 Q190 84 236 80" fill="none" stroke={colors.ink} strokeWidth={1.1} />
      <line x1={190} y1={82} x2={190} y2={166} stroke={colors.inkMuted} strokeWidth={1.1} />
      <path d="M144 82 Q152 108 140 124 M236 82 Q228 108 240 124" fill="none" stroke={colors.inkSubtle} strokeWidth={1} />
      {/* Knicker length (above knee), Knee & 3/4 calf dashed cut lines */}
      <line x1={148} y1={266} x2={232} y2={266} stroke={colors.borderStrong} strokeWidth={1} strokeDasharray="3 3" />
      <line x1={151} y1={304} x2={229} y2={304} stroke={colors.inkSubtle} strokeWidth={0.9} strokeDasharray="2 3" />
      <line x1={155} y1={356} x2={225} y2={356} stroke={colors.borderStrong} strokeWidth={1} strokeDasharray="3 3" />
    </g>
  );
}

function FemaleHeadgearSvg() {
  return (
    <g aria-hidden="true">
      {/* Shoulders & neck */}
      <path
        d="M118 398 Q144 358 168 346 L170 296 L210 296 L212 346 Q236 358 262 398"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      {/* Ears & earrings */}
      <path d="M138 220 C128 222 128 250 140 252" fill={colors.surface} stroke={colors.ink} strokeWidth={1.4} />
      <path d="M242 220 C252 222 252 250 240 252" fill={colors.surface} stroke={colors.ink} strokeWidth={1.4} />
      <circle cx={133} cy={256} r={3.5} fill="none" stroke={colors.inkMuted} strokeWidth={1.1} />
      <circle cx={247} cy={256} r={3.5} fill="none" stroke={colors.inkMuted} strokeWidth={1.1} />
      {/* Face */}
      <path
        d="M138 202 C138 246 154 286 172 298 C182 304 198 304 208 298 C226 286 242 246 242 202"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.6}
      />
      {/* Subtle features */}
      <path d="M158 220 Q168 214 178 220 M202 220 Q212 214 222 220" fill="none" stroke={colors.inkSubtle} strokeWidth={1.1} strokeLinecap="round" />
      <path d="M176 268 Q190 274 204 268" fill="none" stroke={colors.inkSubtle} strokeWidth={1.1} strokeLinecap="round" />
      {/* Classic Gele head-tie wrap silhouette */}
      <path
        d="M138 204 C124 186 116 148 134 118 C150 92 174 86 190 88 C210 86 236 96 248 126 C260 154 254 188 242 204 C218 192 162 192 138 204 Z"
        fill={colors.primaryTint}
        stroke={colors.ink}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      {/* Layered Gele pleat lines */}
      <path d="M130 166 Q190 144 250 166" fill="none" stroke={colors.inkMuted} strokeWidth={1.1} />
      <path d="M132 146 Q190 124 248 146" fill="none" stroke={colors.inkMuted} strokeWidth={1} />
      <path d="M142 124 Q190 106 238 124" fill="none" stroke={colors.inkSubtle} strokeWidth={0.9} />
    </g>
  );
}

function FemaleGownSvg() {
  return (
    <g aria-hidden="true">
      {/* Head */}
      <ellipse cx={190} cy={44} rx={13} ry={17} fill={colors.surface} stroke={colors.ink} strokeWidth={1.5} />
      {/* Neck */}
      <path d="M178 60 L176 78 M202 60 L204 78" fill="none" stroke={colors.ink} strokeWidth={1.4} />
      {/* Full-length Gown silhouette */}
      <path
        d="M176 78 L146 94 C150 114 152 124 152 132 C152 142 157 148 160 154 C162 162 162 168 162 174 C154 190 144 202 144 214 L134 320 L128 376 L124 448 Q190 456 256 448 L252 376 L246 320 L236 214 C236 202 226 190 218 174 C218 168 218 162 220 154 C223 148 228 142 228 132 C228 124 230 114 234 94 L204 78"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      {/* Left arm */}
      <path
        d="M146 94 L132 134 L124 176 L116 214 L113 230 C115 233 120 232 121 228 L126 214 L135 176 L143 134 L152 114"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      {/* Right arm */}
      <path
        d="M234 94 L248 134 L256 176 L264 214 L267 230 C265 233 260 232 259 228 L254 214 L245 176 L237 134 L228 114"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      {/* Necklines (Round scoop, off-shoulder dashed), Bust apex dots, Waist seam, Knee & 3/4 hem markers */}
      <path d="M174 80 Q190 100 206 80" fill="none" stroke={colors.inkMuted} strokeWidth={1.1} />
      <path d="M144 102 Q190 112 236 102" fill="none" stroke={colors.borderStrong} strokeWidth={0.9} strokeDasharray="3 2" />
      <circle cx={175} cy={134} r={2.2} fill={colors.inkMuted} />
      <circle cx={205} cy={134} r={2.2} fill={colors.inkMuted} />
      <path d="M162 174 Q190 179 218 174" fill="none" stroke={colors.inkMuted} strokeWidth={1} />
      <path d="M134 320 Q190 326 246 320" fill="none" stroke={colors.borderStrong} strokeWidth={0.9} strokeDasharray="3 3" />
      <path d="M128 376 Q190 383 252 376" fill="none" stroke={colors.borderStrong} strokeWidth={0.9} strokeDasharray="3 3" />
    </g>
  );
}

function FemaleBlouseSvg() {
  return (
    <g aria-hidden="true">
      {/* Head & neck */}
      <path
        d="M168 48 C168 28 178 20 190 20 C202 20 212 28 212 48 C212 60 204 68 190 69 C176 68 168 60 168 48 Z"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.5}
      />
      {/* Tailored Blouse torso (shoulder to hip hem) */}
      <path
        d="M168 68 L166 90 L122 108 C126 146 130 172 132 196 C133 212 138 224 140 232 C144 248 146 262 146 274 C138 300 130 324 128 346 Q190 358 252 346 C250 324 242 300 234 274 C234 262 236 248 240 232 C242 224 247 212 248 196 C250 172 254 146 258 108 L214 90 L212 68"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      {/* Left sleeve & arm */}
      <path
        d="M122 108 L104 190 L94 276 L84 356 L104 358 L116 278 L124 192 L132 142"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      {/* Right sleeve & arm */}
      <path
        d="M258 108 L276 190 L286 276 L296 356 L276 358 L264 278 L256 192 L248 142"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      {/* Neckline variations (Bishop, Round, Off-shoulder), Bust apex, Under-bust, Half-length waist */}
      <path d="M166 76 Q190 84 214 76" fill="none" stroke={colors.inkMuted} strokeWidth={1.1} />
      <path d="M166 88 Q190 128 214 88" fill="none" stroke={colors.ink} strokeWidth={1.2} />
      <path d="M114 122 Q190 136 266 122" fill="none" stroke={colors.borderStrong} strokeWidth={0.9} strokeDasharray="3 2" />
      <circle cx={166} cy={196} r={3} fill={colors.inkMuted} />
      <circle cx={214} cy={196} r={3} fill={colors.inkMuted} />
      <path d="M140 228 Q190 236 240 228" fill="none" stroke={colors.borderStrong} strokeWidth={0.9} strokeDasharray="2 3" />
      <path d="M146 274 Q190 282 234 274" fill="none" stroke={colors.inkMuted} strokeWidth={1.1} />
      {/* Short & 3/4 sleeve cuff dashed guides */}
      <line x1={103} y1={190} x2={125} y2={190} stroke={colors.borderStrong} strokeWidth={0.9} strokeDasharray="3 2" />
      <line x1={93} y1={276} x2={115} y2={276} stroke={colors.borderStrong} strokeWidth={0.9} strokeDasharray="3 2" />
    </g>
  );
}

function FemaleEnglishShirtSvg() {
  return (
    <g aria-hidden="true">
      {/* Head & neck */}
      <path
        d="M168 48 C168 28 178 20 190 20 C202 20 212 28 212 48 C212 60 204 68 190 69 C176 68 168 60 168 48 Z"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.5}
      />
      {/* Tailored English Shirt body with curved shirt tail */}
      <path
        d="M168 68 L166 88 L122 108 L134 190 L144 266 C138 302 132 332 130 356 Q160 374 190 374 Q220 374 250 356 C248 332 242 302 236 266 L246 190 L258 108 L214 88 L212 68"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      {/* Sleeves */}
      <path
        d="M122 108 L104 192 L94 276 L84 356 L104 358 L116 278 L124 192 L132 142"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <path
        d="M258 108 L276 192 L286 276 L296 356 L276 358 L264 278 L256 192 L248 142"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      {/* Structured Collar, button placket, bust darts, waist line & cuffs */}
      <path d="M166 84 L178 106 L190 92 L202 106 L214 84" fill={colors.primaryTint} stroke={colors.ink} strokeWidth={1.3} strokeLinejoin="round" />
      <line x1={190} y1={92} x2={190} y2={372} stroke={colors.inkMuted} strokeWidth={1.1} />
      {[124, 158, 192, 226, 260, 294, 328].map((y) => (
        <circle key={y} cx={190} cy={y} r={2} fill={colors.ink} />
      ))}
      <path d="M144 266 Q190 274 236 266" fill="none" stroke={colors.borderStrong} strokeWidth={0.9} strokeDasharray="3 3" />
      <line x1={103} y1={192} x2={125} y2={192} stroke={colors.borderStrong} strokeWidth={0.9} strokeDasharray="3 2" />
      <line x1={93} y1={276} x2={115} y2={276} stroke={colors.borderStrong} strokeWidth={0.9} strokeDasharray="3 2" />
    </g>
  );
}

function FemaleSkirtSvg() {
  return (
    <g aria-hidden="true">
      {/* Skirt silhouette from natural waist to ankle */}
      <path
        d="M146 70 L234 70 C244 102 252 124 252 144 L256 212 L260 282 L262 364 L264 446 Q190 456 116 446 L118 364 L120 282 L124 212 L128 144 C128 124 136 102 146 70 Z"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      {/* Waistband & darts */}
      <path d="M144 82 Q190 87 236 82" fill="none" stroke={colors.ink} strokeWidth={1.2} />
      <path d="M168 84 L164 128 M212 84 L216 128" fill="none" stroke={colors.inkSubtle} strokeWidth={1} />
      {/* Mini, Knee, and Three-Quarter skirt hem markers */}
      <path d="M124 212 Q190 218 256 212" fill="none" stroke={colors.borderStrong} strokeWidth={1} strokeDasharray="3 3" />
      <path d="M120 282 Q190 288 260 282" fill="none" stroke={colors.borderStrong} strokeWidth={1} strokeDasharray="3 3" />
      <path d="M118 364 Q190 370 262 364" fill="none" stroke={colors.borderStrong} strokeWidth={1} strokeDasharray="3 3" />
    </g>
  );
}

function FemalePantSvg() {
  return (
    <g aria-hidden="true">
      {/* High-waist contoured Female Trouser / Pant */}
      <path
        d="M148 70 L232 70 C244 100 252 118 252 134 C252 166 244 202 232 264 L222 356 L212 438 L192 438 L192 174 L188 174 L188 438 L168 438 L158 356 L148 264 C136 202 128 166 128 134 C128 118 136 100 148 70 Z"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      {/* Waistband, darts & front seam */}
      <path d="M147 82 Q190 86 233 82" fill="none" stroke={colors.ink} strokeWidth={1.1} />
      <path d="M168 84 L166 116 M212 84 L214 116" fill="none" stroke={colors.inkSubtle} strokeWidth={1} />
      <line x1={190} y1={84} x2={190} y2={166} stroke={colors.inkMuted} strokeWidth={1} />
      {/* Knicker, Knee, Three-quarter dashed hem lines */}
      <line x1={148} y1={264} x2={232} y2={264} stroke={colors.borderStrong} strokeWidth={1} strokeDasharray="3 3" />
      <line x1={152} y1={304} x2={228} y2={304} stroke={colors.inkSubtle} strokeWidth={0.9} strokeDasharray="2 3" />
      <line x1={158} y1={356} x2={222} y2={356} stroke={colors.borderStrong} strokeWidth={1} strokeDasharray="3 3" />
    </g>
  );
}

export const DIAGRAM_ARTWORK: Record<DiagramId, () => ReactElement> = {
  male_upper_body: MaleUpperBodySvg,
  male_headgear: MaleHeadGearSvg,
  male_lower_body: MaleLowerBodySvg,
  female_headgear: FemaleHeadgearSvg,
  female_gown: FemaleGownSvg,
  female_blouse: FemaleBlouseSvg,
  female_english_shirt: FemaleEnglishShirtSvg,
  female_skirt: FemaleSkirtSvg,
  female_pant: FemalePantSvg,
};
