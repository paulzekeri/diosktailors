import { addDaysISO } from '@/lib/date';

import { createStandardCategories } from '../categories';
import { CHILDREN_FIELDS, MEN_FIELDS, WOMEN_FIELDS } from '../templates';
import { DEFAULT_WHATSAPP_TEMPLATES } from '../whatsappTemplates';
import type {
  BusinessProfile,
  BusinessSettings,
  Category,
  CategoryMeasurement,
  Customer,
  Measurement,
  Project,
  Referral,
  Subscription,
  Template,
  WhatsAppTemplate,
} from '../types';

/**
 * Bump when the seeded shape changes: `hydrate()` compares this with the stored
 * database and re-seeds rather than reading a row that no longer has the fields
 * a screen expects. v2 adds settings, WhatsApp templates and referrals (P7).
 */
export const MOCK_VERSION = 3;


export interface MockCredential {
  userId: string;
  password: string;
  fullName: string;
  email: string;
}

export interface MockDatabase {
  version: number;
  businesses: BusinessProfile[];
  subscriptions: Subscription[];
  settings: BusinessSettings[];
  whatsappTemplates: WhatsAppTemplate[];
  referrals: Referral[];
  customers: Customer[];
  templates: Template[];
  /** The platform garment catalogue (R2.2a) — `businessId: null` rows plus any of the business's own. */
  categories: Category[];
  measurements: Measurement[];
  /** R2.2 — one editable row per customer + garment. */
  categoryMeasurements: CategoryMeasurement[];
  projects: Project[];
  credentials: MockCredential[];
}


export const DEMO_PASSWORD = 'demo1234';

export const DEMO_ACCOUNTS = [
  { key: 'trialing', email: 'adaeze@dioks.app', label: 'Active studio', hint: '9-day trial · full data' },
  { key: 'expired', email: 'expired@dioks.app', label: 'Expired', hint: 'read-only paywall demo' },
  { key: 'new', email: 'new@dioks.app', label: 'Brand new', hint: 'empty state demo' },
] as const;

const now = () => new Date().toISOString();
const iso = (days: number) => addDaysISO(days);
/** Celebrations are month + day only (R2.1) — a year is never stored. */
const mmdd = (days: number) => addDaysISO(days).slice(5, 10);
const stamp = (days: number) => `${iso(days)}T09:00:00.000Z`;

function business(
  overrides: Partial<BusinessProfile> & Pick<BusinessProfile, 'id' | 'userId' | 'businessName'>,
): BusinessProfile {
  return {
    whatsappNumber: '+2348030000000',
    socialMedia: {},
    preferredUnit: 'inches',
    referralCode: 'DIOKS-DEMO',
    timezone: 'Africa/Lagos',
    createdAt: now(),
    updatedAt: now(),
    ...overrides,
  };
}

function customer(
  index: number,
  businessId: string,
  fullName: string,
  phoneE164: string,
  extra: Partial<Customer> = {},
): Customer {
  return {
    id: `cus_${index}`,
    businessId,
    fullName,
    phoneE164,
    createdAt: now(),
    updatedAt: now(),
    ...extra,
  };
}

function project(
  index: number,
  businessId: string,
  customerId: string,
  name: string,
  status: Project['status'],
  expectedInDays: number,
  extra: Partial<Project> = {},
): Project {
  return {
    id: `prj_${index}`,
    businessId,
    customerId,
    name,
    status,
    orderReceivedAt: iso(expectedInDays - 14),
    expectedDeliveryAt: iso(expectedInDays),
    attachments: [],
    createdAt: now(),
    updatedAt: now(),
    ...extra,
  };
}

function settingsFor(businessId: string): BusinessSettings {
  return {
    businessId,
    remindersEnabled: true,
    reminderTime: '08:00',
    theme: 'light',
    updatedAt: now(),
  };
}

function whatsappTemplatesFor(businessId: string, updatedAt = now()): WhatsAppTemplate[] {
  return DEFAULT_WHATSAPP_TEMPLATES.map((template) => ({
    id: `wa_${businessId}_${template.key}`,
    businessId,
    key: template.key,
    label: template.label,
    body: template.body,
    updatedAt,
  }));
}

/**
 * Every business gets the P7 defaults: one settings row and the six WhatsApp
 * messages. Called from onboarding (`business.create`) and from the seed, so a
 * brand-new signup and the demo accounts behave identically.
 */
export function seedBusinessDefaults(database: MockDatabase, businessId: string): void {
  if (!database.settings.some((row) => row.businessId === businessId)) {
    database.settings.push(settingsFor(businessId));
  }
  if (!database.whatsappTemplates.some((row) => row.businessId === businessId)) {
    database.whatsappTemplates.push(...whatsappTemplatesFor(businessId));
  }
}

/**
 * The standard garment catalogue (R2.2a). Idempotent on purpose: a database stored
 * before this round gains the catalogue on its next read, instead of a MOCK_VERSION
 * bump that would throw away the customers a tailor already entered.
 */
export function seedStandardCategories(database: MockDatabase): void {
  if (database.categories && database.categories.length > 0) return;
  database.categories = createStandardCategories();
}

/** Demo garments, so the profile shows "Taken" beside "Not taken" from first launch. */
const DEMO_GARMENT_MEASUREMENTS: ReadonlyArray<{
  customerId: string;
  categoryId: string;
  data: Record<string, number>;
  daysAgo: number;
}> = [
  {
    customerId: 'cus_1',
    categoryId: 'cat_women_gown',
    data: {
      bust: 38,
      under_bust: 32,
      waist: 32.5,
      hip: 41,
      shoulder: 15.5,
      sleeve_length: 23,
      back_length: 16,
      front_length: 17.5,
      gown_length: 58,
    },
    daysAgo: 12,
  },
  {
    customerId: 'cus_2',
    categoryId: 'cat_women_blouse',
    data: { bust: 36, waist: 30, shoulder: 15, sleeve_length: 22, neck: 14, top_length: 24 },
    daysAgo: 30,
  },
  { customerId: 'cus_7', categoryId: 'cat_women_skirt', data: { waist: 31, hip: 40, skirt_length: 40 }, daysAgo: 18 },
];

/**
 * R2.2 — the demo's per-garment measurements. Two sources, one code path:
 *  1. **the migration** (spec §5): each customer's current *versioned* measurement is
 *     filed under **Custom / Other**, so no number disappears when versions go away;
 *  2. **a real garment** for the busiest demo customers, so the list is not all "Not taken".
 * Idempotent, so a database stored before R2.2 gains them on its next read.
 */
export function seedCategoryMeasurements(database: MockDatabase): void {
  if (database.categoryMeasurements && database.categoryMeasurements.length > 0) return;
  database.categoryMeasurements = [];

  for (const legacy of database.measurements ?? []) {
    if (!legacy.isCurrent) continue;
    database.categoryMeasurements.push({
      id: `cm_${legacy.id}`,
      businessId: legacy.businessId,
      customerId: legacy.customerId,
      categoryId: 'cat_unisex_custom',
      data: { ...legacy.data },
      unit: legacy.unit,
      notes: 'Filed from the old measurement book.',
      updatedAt: legacy.recordedAt,
    });
  }

  for (const demo of DEMO_GARMENT_MEASUREMENTS) {
    const owner = database.customers.find((customer) => customer.id === demo.customerId);
    if (!owner) continue;
    database.categoryMeasurements.push({
      id: `cm_${demo.customerId}_${demo.categoryId}`,
      businessId: owner.businessId,
      customerId: demo.customerId,
      categoryId: demo.categoryId,
      data: { ...demo.data },
      unit: 'inches',
      updatedAt: `${iso(-demo.daysAgo)}T09:00:00.000Z`,
    });
  }
}

export function createSeedDatabase(): MockDatabase {
  const b1: BusinessProfile = business({
    id: 'biz_adaeze',
    userId: 'usr_adaeze',
    businessName: 'Adaeze Couture',
    whatsappNumber: '+2348031234567',
    phoneNumber: '+2348031234567',
    email: 'adaeze@dioks.app',
    address: 'Lekki Phase 1, Lagos',
    socialMedia: { instagram: '@adaezecouture', tiktok: '@adaezecouture' },
    referralCode: 'DIOKS-ADAE',
  });

  const b2: BusinessProfile = business({
    id: 'biz_expired',
    userId: 'usr_expired',
    businessName: 'Bola Threads',
    whatsappNumber: '+2348059876543',
    email: 'expired@dioks.app',
    referralCode: 'DIOKS-BOLA',
  });

  const customers: Customer[] = [
    customer(1, b1.id, 'Adaeze Okafor', '+2348031234567', {
      birthday: mmdd(3),
      gender: 'female',
      notes: 'Prefers fitted bodices. Allergic to raw lace.',
    }),
    customer(2, b1.id, 'Bola Adeyemi', '+2348052345678', {
      birthday: mmdd(6),
      gender: 'female',
      anniversary: mmdd(28),
    }),
    customer(3, b1.id, 'Chidinma Eze', '+2348073456789', { gender: 'female' }),
    customer(4, b1.id, 'Funke Balogun', '+2348094567890', { gender: 'female', birthday: mmdd(40) }),
    customer(5, b1.id, 'Ngozi Ibe', '+2348025678901', { gender: 'female' }),
    customer(6, b1.id, 'Yetunde Salami', '+2348066789012', { gender: 'female' }),
    customer(7, b2.id, 'Grace Okon', '+2348087890123', { gender: 'female' }),
    customer(8, b2.id, 'Halima Bello', '+2348038901234', { gender: 'female' }),
    // Trash demo (P7): one row inside its final week, one freshly deleted.
    customer(9, b1.id, 'Ifeoma Nwosu', '+2348012345678', { gender: 'female', deletedAt: stamp(-23) }),
    customer(10, b1.id, 'Amaka Obi', '+2348098765432', { gender: 'female', deletedAt: stamp(-2) }),
  ];

  const referrals: Referral[] = [
    {
      id: 'ref_1',
      referrerBusinessId: b1.id,
      inviteeBusinessName: 'Nneka Stitches',
      joinedAt: stamp(-24),
      status: 'subscribed',
    },
    {
      id: 'ref_2',
      referrerBusinessId: b1.id,
      inviteeBusinessName: 'Tola Bridals',
      joinedAt: stamp(-6),
      status: 'trial',
    },
  ];

  const templates: Template[] = [
    {
      id: 'tpl_women',
      businessId: b1.id,
      name: 'Women — Standard',
      isDefault: true,
      fields: WOMEN_FIELDS,
      createdAt: now(),
    },
    {
      id: 'tpl_men',
      businessId: b1.id,
      name: 'Men — Standard',
      isDefault: false,
      fields: MEN_FIELDS,
      createdAt: now(),
    },
    {
      id: 'tpl_children',
      businessId: b1.id,
      name: 'Children — Standard',
      isDefault: false,
      fields: CHILDREN_FIELDS,
      createdAt: now(),
    },
  ];

  const womenValues: Record<string, number> = {
    neck: 14,
    shoulder: 15.5,
    bust: 38,
    under_bust: 32,
    waist: 32.5,
    hip: 41,
    sleeve_length: 23,
    bicep: 12,
    armhole: 17,
    wrist: 6.25,
    back_length: 16,
    front_length: 17.5,
    gown_length: 58,
    skirt_length: 41,
    thigh: 24,
    knee: 15,
    trouser_length: 40,
    inseam: 30,
  };

  const measurements: Measurement[] = [
    {
      id: 'mea_1_v1',
      businessId: b1.id,
      customerId: 'cus_1',
      version: 1,
      data: { ...womenValues, waist: 31, hip: 40 },
      unit: 'inches',
      isCurrent: false,
      recordedAt: stamp(-120),
    },
    {
      id: 'mea_1_v2',
      businessId: b1.id,
      customerId: 'cus_1',
      version: 2,
      data: womenValues,
      unit: 'inches',
      isCurrent: true,
      notes: 'Re-measured after fitting.',
      recordedAt: stamp(-12),
    },
    {
      id: 'mea_2_v1',
      businessId: b1.id,
      customerId: 'cus_2',
      version: 1,
      data: { ...womenValues, bust: 36, waist: 30, hip: 39 },
      unit: 'inches',
      isCurrent: true,
      recordedAt: stamp(-30),
    },
  ];

  const projects: Project[] = [
    project(1, b1.id, 'cus_1', 'Wedding gown', 'in_progress', 5, {
      categoryId: 'cat_women_gown',
      description: 'Ivory duchess satin, corset bodice, cathedral train.',
      instructions: 'Beading on the bodice only. Pick-up 4pm Saturday.',
    }),
    project(2, b1.id, 'cus_2', 'Aso-ebi set (6 yards)', 'pending', 12, {
      categoryId: 'cat_women_blouse',
      description: 'Coral lace with matching gele.',
    }),
    project(3, b1.id, 'cus_3', 'Kaftan', 'completed', -2, {
      instructions: 'Awaiting customer pick-up.',
    }),
    project(4, b1.id, 'cus_4', 'Two-piece suit', 'delivered', -10, { collectedAt: iso(-9) }),
    project(5, b1.id, 'cus_5', 'Bridesmaid dress', 'archived', -40, { collectedAt: iso(-38) }),
    project(6, b1.id, 'cus_6', 'Corporate shirt', 'pending', -1, { notes: 'Fabric delivered late.' }),
    project(7, b1.id, 'cus_1', 'Ankara jumpsuit', 'in_progress', 2),
    project(8, b1.id, 'cus_2', 'Agbada set', 'completed', 1),
    project(9, b2.id, 'cus_7', 'School uniform batch', 'in_progress', 4),
    project(10, b2.id, 'cus_8', 'Blouse', 'pending', 9),
  ];

  const subscriptions: Subscription[] = [
    { businessId: b1.id, status: 'trialing', planName: 'MVP Regular', trialEndsAt: stamp(9) },
    {
      businessId: b2.id,
      status: 'expired',
      planName: 'MVP Regular',
      trialEndsAt: stamp(-30),
      currentPeriodEnd: stamp(-5),
    },
  ];

  const credentials: MockCredential[] = [
    { userId: 'usr_adaeze', email: 'adaeze@dioks.app', password: DEMO_PASSWORD, fullName: 'Adaeze Okafor' },
    { userId: 'usr_expired', email: 'expired@dioks.app', password: DEMO_PASSWORD, fullName: 'Bola Adeyemi' },
    { userId: 'usr_new', email: 'new@dioks.app', password: DEMO_PASSWORD, fullName: 'New Tailor' },
  ];

  const database: MockDatabase = {
    version: MOCK_VERSION,
    businesses: [b1, b2],
    subscriptions,
    settings: [settingsFor(b1.id), settingsFor(b2.id)],
    whatsappTemplates: [...whatsappTemplatesFor(b1.id), ...whatsappTemplatesFor(b2.id)],
    referrals,
    customers,
    templates,
    categories: createStandardCategories(),
    measurements,
    categoryMeasurements: [],
    projects,
    credentials,
  };

  // One code path for the per-garment demo data — fresh seed or upgraded store alike.
  seedCategoryMeasurements(database);
  return database;
}

