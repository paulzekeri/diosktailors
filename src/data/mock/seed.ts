import { addDaysISO, toISODate } from '@/lib/date';

import { createStandardCategories } from '../categories';
import { DEFAULT_WHATSAPP_TEMPLATES } from '../whatsappTemplates';
import type {
  BusinessProfile,
  BusinessSettings,
  Category,
  CategoryMeasurement,
  Community,
  CommunityInvite,
  CommunityMessage,
  Customer,
  DiscoverableTailor,
  FinanceEntry,
  Project,
  Referral,
  Subscription,
  WhatsAppTemplate,
} from '../types';

/**
 * Bump when the seeded shape changes: `hydrate()` compares this with the stored
 * database and re-seeds rather than reading a row that no longer has the fields
 * a screen expects. v4 (R2.2c) removes templates and versioned measurements; the
 * demo's numbers now live per garment.
 */
export const MOCK_VERSION = 4;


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
  /** The platform garment catalogue (R2.2a) — `businessId: null` rows plus any of the business's own. */
  categories: Category[];
  /** R2.2 — one editable row per customer + garment. */
  categoryMeasurements: CategoryMeasurement[];
  projects: Project[];
  financeEntries: FinanceEntry[];
  communities: Community[];
  communityMessages: CommunityMessage[];
  communityDirectory: DiscoverableTailor[];
  communityInvites: CommunityInvite[];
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

/** Returns a valid calendar date inside the current month, never in the future. */
function currentMonthDayISO(targetDay: number): string {
  const today = new Date();
  const clampedDay = Math.max(1, Math.min(today.getDate(), targetDay));
  return toISODate(new Date(today.getFullYear(), today.getMonth(), clampedDay));
}

/** Returns a valid calendar date inside the previous month. */
function prevMonthDayISO(targetDay: number): string {
  const today = new Date();
  const lastDayPrevMonth = new Date(today.getFullYear(), today.getMonth(), 0).getDate();
  const clampedDay = Math.max(1, Math.min(lastDayPrevMonth, targetDay));
  return toISODate(new Date(today.getFullYear(), today.getMonth() - 1, clampedDay));
}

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
  notes?: string;
}> = [
  {
    customerId: 'cus_1',
    categoryId: 'cat_unisex_custom',
    // R2.2 spec §5: the old measurement book's 18 numbers live on, under Custom / Other.
    notes: 'Filed from the old measurement book.',
    data: {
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
    },
    daysAgo: 120,
  },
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
 * R2.2 — the demo's per-garment measurements: real garments plus the old measurement
 * book's numbers filed under **Custom / Other** (spec §5), so nothing the demo used
 * to show disappears. Idempotent, so an older store gains them on its next read.
 */
export function seedCategoryMeasurements(database: MockDatabase): void {
  if (database.categoryMeasurements && database.categoryMeasurements.length > 0) return;
  database.categoryMeasurements = [];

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
      notes: demo.notes,
      updatedAt: `${iso(-demo.daysAgo)}T09:00:00.000Z`,
    });
  }
}

const SEEDED_PROJECT_FEES: Record<string, number> = {
  prj_1: 120_000,
  prj_2: 45_000,
  prj_3: 35_000,
  prj_4: 65_000,
  prj_5: 40_000,
  prj_6: 18_000,
  prj_7: 32_000,
  prj_8: 85_000,
  prj_9: 54_000,
  prj_10: 15_000,
};

/**
 * Seeds realistic daily income (job deposits, balance payments, haberdashery sales)
 * and tailoring expenses (lining, threads, buttons, outside weaving, workshop power).
 * Idempotent so an existing stored browser DB gains financial mock data on first read.
 */
export function seedFinanceData(database: MockDatabase): void {
  database.projects.forEach((proj) => {
    if (proj.amountCharged === undefined && SEEDED_PROJECT_FEES[proj.id] !== undefined) {
      proj.amountCharged = SEEDED_PROJECT_FEES[proj.id];
    }
  });

  if (database.financeEntries && database.financeEntries.length > 0) return;

  const created = now();
  const entry = (
    id: string,
    businessId: string,
    type: FinanceEntry['type'],
    source: FinanceEntry['source'],
    title: string,
    amount: number,
    entryDate: string,
    extra: Partial<FinanceEntry> = {},
  ): FinanceEntry => ({
    id,
    businessId,
    type,
    source,
    title,
    amount,
    entryDate,
    createdAt: created,
    updatedAt: created,
    ...extra,
  });

  database.financeEntries = [
    // Current month — Adaeze Couture Income
    entry('fin_1', 'biz_adaeze', 'income', 'job_payment', 'Part payment · Wedding gown', 70_000, currentMonthDayISO(2), {
      projectId: 'prj_1',
      customerId: 'cus_1',
      notes: 'Bank transfer deposit at measurement fitting',
    }),
    entry('fin_2', 'biz_adaeze', 'income', 'job_payment', 'Balance payment · Agbada set', 35_000, currentMonthDayISO(5), {
      projectId: 'prj_8',
      customerId: 'cus_2',
      notes: 'Paid in full ahead of pickup',
    }),
    entry('fin_3', 'biz_adaeze', 'income', 'job_payment', 'Part payment · Aso-ebi set (6 yards)', 25_000, currentMonthDayISO(4), {
      projectId: 'prj_2',
      customerId: 'cus_2',
    }),
    entry('fin_4', 'biz_adaeze', 'income', 'job_payment', 'Part payment · Ankara jumpsuit', 20_000, currentMonthDayISO(3), {
      projectId: 'prj_7',
      customerId: 'cus_1',
    }),
    entry('fin_5', 'biz_adaeze', 'income', 'job_payment', 'Part payment · Kaftan', 20_000, currentMonthDayISO(1), {
      projectId: 'prj_3',
      customerId: 'cus_3',
    }),
    entry('fin_6', 'biz_adaeze', 'income', 'job_payment', 'Balance payment · Two-piece suit', 30_000, currentMonthDayISO(2), {
      projectId: 'prj_4',
      customerId: 'cus_4',
      notes: 'Collected & balanced',
    }),
    entry('fin_7', 'biz_adaeze', 'income', 'item_sale', 'Sold threads & machine needles', 4_500, currentMonthDayISO(5), {
      notes: 'Walk-in tailor bought 6 spools & size 14 needles',
    }),
    entry('fin_8', 'biz_adaeze', 'income', 'item_sale', 'Sold pearl buttons & invisible zips', 6_000, currentMonthDayISO(6), {
      notes: 'Sold from shop tray',
    }),
    entry('fin_9', 'biz_adaeze', 'income', 'other_income', 'Express sleeve adjustment', 5_000, currentMonthDayISO(6), {
      notes: 'Same-day alteration',
    }),

    // Current month — Adaeze Couture Expenses
    entry('fin_10', 'biz_adaeze', 'expense', 'materials', 'Bridal satin lining & boning', 14_500, currentMonthDayISO(3), {
      projectId: 'prj_1',
      customerId: 'cus_1',
      notes: '4 yards ivory satin lining + corset boning',
    }),
    entry('fin_11', 'biz_adaeze', 'expense', 'general', 'Lining, threads & buttons restock', 8_200, currentMonthDayISO(1)),
    entry('fin_12', 'biz_adaeze', 'expense', 'outside_work', 'Outside weaving (overlocking)', 5_500, currentMonthDayISO(4), {
      projectId: 'prj_8',
      customerId: 'cus_2',
    }),
    entry('fin_13', 'biz_adaeze', 'expense', 'general', 'NEPA light bill (prepaid meter)', 10_000, currentMonthDayISO(2)),
    entry('fin_14', 'biz_adaeze', 'expense', 'general', 'Generator servicing & spark plug', 6_500, currentMonthDayISO(5)),
    entry('fin_15', 'biz_adaeze', 'expense', 'general', 'Fuel for generator', 7_500, currentMonthDayISO(6)),
    entry('fin_16', 'biz_adaeze', 'expense', 'general', 'Food / lunch from studio cash', 2_500, currentMonthDayISO(6)),

    // Previous month — Adaeze Couture (so switching months shows full history)
    entry('fin_17', 'biz_adaeze', 'income', 'job_payment', 'Part payment · Agbada set', 50_000, prevMonthDayISO(22), {
      projectId: 'prj_8',
      customerId: 'cus_2',
    }),
    entry('fin_18', 'biz_adaeze', 'income', 'job_payment', 'Part payment · Two-piece suit', 35_000, prevMonthDayISO(15), {
      projectId: 'prj_4',
      customerId: 'cus_4',
    }),
    entry('fin_19', 'biz_adaeze', 'income', 'job_payment', 'Full payment · Bridesmaid dress', 40_000, prevMonthDayISO(10), {
      projectId: 'prj_5',
      customerId: 'cus_5',
    }),
    entry('fin_20', 'biz_adaeze', 'income', 'job_payment', 'Part payment · Corporate shirt', 10_000, prevMonthDayISO(20), {
      projectId: 'prj_6',
      customerId: 'cus_6',
    }),
    entry('fin_21', 'biz_adaeze', 'income', 'item_sale', 'Sold threads & hemming gum', 3_200, prevMonthDayISO(18)),
    entry('fin_22', 'biz_adaeze', 'expense', 'materials', 'Suit lining, shoulder pads & zips', 16_000, prevMonthDayISO(16), {
      projectId: 'prj_4',
      customerId: 'cus_4',
    }),
    entry('fin_23', 'biz_adaeze', 'expense', 'outside_work', 'Outside weaving & embroidery', 11_000, prevMonthDayISO(21), {
      projectId: 'prj_8',
      customerId: 'cus_2',
    }),
    entry('fin_24', 'biz_adaeze', 'expense', 'general', 'Fuel & NEPA light bill', 12_500, prevMonthDayISO(12)),

    // Bola Threads (expired studio demo)
    entry('fin_25', 'biz_expired', 'income', 'job_payment', 'Part payment · School uniform batch', 30_000, currentMonthDayISO(2), {
      projectId: 'prj_9',
      customerId: 'cus_7',
    }),
    entry('fin_26', 'biz_expired', 'expense', 'materials', 'Bulk collar gumstay & buttons', 8_500, currentMonthDayISO(3), {
      projectId: 'prj_9',
      customerId: 'cus_7',
    }),
  ];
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
    discoverableInDirectory: true,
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


  const projects: Project[] = [
    project(1, b1.id, 'cus_1', 'Wedding gown', 'in_progress', 5, {
      categoryId: 'cat_women_gown',
      description: 'Ivory duchess satin, corset bodice, cathedral train.',
      instructions: 'Beading on the bodice only. Pick-up 4pm Saturday.',
      amountCharged: 120_000,
    }),
    project(2, b1.id, 'cus_2', 'Aso-ebi set (6 yards)', 'pending', 12, {
      categoryId: 'cat_women_blouse',
      proposedStartAt: iso(4),
      description: 'Coral lace with matching gele.',
      amountCharged: 45_000,
    }),
    project(3, b1.id, 'cus_3', 'Kaftan', 'completed', -2, {
      instructions: 'Awaiting customer pick-up.',
      amountCharged: 35_000,
    }),
    project(4, b1.id, 'cus_4', 'Two-piece suit', 'delivered', -10, {
      collectedAt: iso(-9),
      amountCharged: 65_000,
    }),
    project(5, b1.id, 'cus_5', 'Bridesmaid dress', 'archived', -40, {
      collectedAt: iso(-38),
      amountCharged: 40_000,
    }),
    project(6, b1.id, 'cus_6', 'Corporate shirt', 'pending', -1, {
      notes: 'Fabric delivered late.',
      amountCharged: 18_000,
    }),
    project(7, b1.id, 'cus_1', 'Ankara jumpsuit', 'in_progress', 2, {
      amountCharged: 32_000,
    }),
    project(8, b1.id, 'cus_2', 'Agbada set', 'completed', 1, {
      amountCharged: 85_000,
    }),
    project(9, b2.id, 'cus_7', 'School uniform batch', 'in_progress', 4, {
      amountCharged: 54_000,
    }),
    project(10, b2.id, 'cus_8', 'Blouse', 'pending', 9, {
      amountCharged: 15_000,
    }),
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
    categories: createStandardCategories(),
    categoryMeasurements: [],
    projects,
    financeEntries: [],
    communities: [],
    communityMessages: [],
    communityDirectory: [],
    communityInvites: [],
    credentials,
  };

  // One code path for the per-garment demo data, finance cashbook, and tailor communities.
  seedCategoryMeasurements(database);
  seedFinanceData(database);
  seedCommunityData(database);
  return database;
}

/**
 * Seeds realistic tailoring communities, cooperative loan notices, group chat,
 * opt-in Tailor Directory peers, and a sample invite. Idempotent so existing
 * cached browser stores upgrade automatically without losing user data.
 */
export function seedCommunityData(database: MockDatabase): void {
  if (!database.communityDirectory || database.communityDirectory.length === 0) {
    database.communityDirectory = [
      {
        businessId: 'dir_kemi',
        studioName: 'Kemi Stitches & Bridals',
        area: 'Ikorodu, Lagos',
        whatsappNumber: '+2348024411890',
        instagram: '@kemistitches_ikd',
        specialty: 'Aso-ebi, bridal gowns & corsets',
      },
      {
        businessId: 'dir_musa',
        studioName: 'Alhaji Musa Kaftan Hub',
        area: 'Ikorodu, Lagos',
        whatsappNumber: '+2348037765421',
        instagram: '@musakaftanhub',
        specialty: 'Agbada, Senator & male kaftans',
      },
      {
        businessId: 'dir_nneka',
        studioName: 'Nneka Stitches',
        area: 'Surulere, Lagos',
        whatsappNumber: '+2348053390211',
        instagram: '@nnekastitches',
        specialty: 'Corporate wear & ready-to-wear',
      },
      {
        businessId: 'dir_tola',
        studioName: 'Tola Bridals',
        area: 'Yaba, Lagos',
        whatsappNumber: '+2348091124578',
        instagram: '@tolabridals',
        specialty: 'Wedding reception dresses & bridesmaids',
      },
      {
        businessId: 'dir_tunde',
        studioName: 'Tunde Bespoke',
        area: 'Ikeja, Lagos',
        whatsappNumber: '+2348069901234',
        instagram: '@tundebespoke',
        specialty: 'Two-piece suits & blazers',
      },
      {
        businessId: 'dir_zainab',
        studioName: 'Zainab Modest Wear',
        area: 'Wuse II, Abuja',
        whatsappNumber: '+2348035512098',
        instagram: '@zainabmodest',
        specialty: 'Abayas, boubous & silk kaftans',
      },
      {
        businessId: 'dir_chinedu',
        studioName: 'Chinedu Tailors Studio',
        area: 'Ikorodu, Lagos',
        whatsappNumber: '+2348078843210',
        specialty: 'School uniforms & bulk contracts',
      },
    ];
  }

  if (database.communities && database.communities.length > 0) return;

  const t1 = stamp(-5);
  const t2 = stamp(-3);
  const t3 = stamp(-2);
  const t4 = stamp(-1);
  const t5 = now();

  database.communities = [
    {
      id: 'com_official_loans',
      name: 'DIOKS Official · Loan & Grant Alerts',
      area: 'Nigeria-wide',
      purpose: 'official',
      joinMode: 'open',
      description:
        'Verified government SME loan windows, BOI/SMEDAN cooperative checklists, and tailoring business grants.',
      inviteCode: 'DIOKS-LOAN',
      createdByBusinessId: null,
      members: [
        {
          businessId: 'admin_dioks',
          studioName: 'DIOKS Cooperative Desk',
          area: 'Lagos',
          role: 'admin',
          joinedAt: t1,
        },
        {
          businessId: 'biz_adaeze',
          studioName: 'Adaeze Couture',
          area: 'Lekki Phase 1, Lagos',
          phone: '+2348031234567',
          instagram: '@adaezecouture',
          role: 'member',
          joinedAt: t1,
        },
        {
          businessId: 'dir_kemi',
          studioName: 'Kemi Stitches & Bridals',
          area: 'Ikorodu, Lagos',
          phone: '+2348024411890',
          instagram: '@kemistitches_ikd',
          role: 'member',
          joinedAt: t1,
        },
        {
          businessId: 'dir_tunde',
          studioName: 'Tunde Bespoke',
          area: 'Ikeja, Lagos',
          phone: '+2348069901234',
          instagram: '@tundebespoke',
          role: 'member',
          joinedAt: t2,
        },
      ],
      pinnedNotice: {
        id: 'not_official_1',
        communityId: 'com_official_loans',
        title: 'BOI & SMEDAN Tailoring Cooperative Loan — Dec Window',
        body: 'Registered cooperatives with 10+ active studios can apply for industrial sewing machines & working-capital loans (single-digit annual interest). Keep 3 months of income & expense PDF statements ready via Income & expenses → Export PDF.',
        tag: 'loan',
        authorName: 'DIOKS Cooperative Desk',
        createdAt: t3,
      },
      lastMessagePreview: 'You can export your 3-month PDF statement straight from Income & expenses.',
      lastMessageAt: t4,
      createdAt: t1,
      updatedAt: t4,
    },
    {
      id: 'com_lekki_guild',
      name: 'Lekki & Island Couture Group',
      area: 'Lekki / VI, Lagos',
      purpose: 'general',
      joinMode: 'open',
      description:
        'Island tailors sharing trusted overlockers, fabric market prices, and overflow subcontracting jobs.',
      inviteCode: 'LEKKI-26',
      createdByBusinessId: 'biz_adaeze',
      members: [
        {
          businessId: 'biz_adaeze',
          studioName: 'Adaeze Couture',
          area: 'Lekki Phase 1, Lagos',
          phone: '+2348031234567',
          instagram: '@adaezecouture',
          role: 'admin',
          joinedAt: t1,
        },
        {
          businessId: 'dir_nneka',
          studioName: 'Nneka Stitches',
          area: 'Surulere, Lagos',
          phone: '+2348053390211',
          instagram: '@nnekastitches',
          role: 'member',
          joinedAt: t2,
        },
        {
          businessId: 'dir_tola',
          studioName: 'Tola Bridals',
          area: 'Yaba, Lagos',
          phone: '+2348091124578',
          instagram: '@tolabridals',
          role: 'member',
          joinedAt: t3,
        },
      ],
      pinnedNotice: {
        id: 'not_lekki_1',
        communityId: 'com_lekki_guild',
        title: 'Balogun Lining & Zipper Bulk Buy — Friday',
        body: 'We are pooling orders for ivory satin lining, invisible zips, and corset boning to get wholesale carton rates. Drop quantities before Thursday 5pm.',
        tag: 'update',
        authorName: 'Adaeze Couture',
        createdAt: t3,
      },
      lastMessagePreview: 'Put me down for 12 yards of bridal satin lining and 2 packs of pearl buttons.',
      lastMessageAt: t5,
      createdAt: t1,
      updatedAt: t5,
    },
    {
      id: 'com_ikorodu_coop',
      name: 'Ikorodu Tailors Cooperative',
      area: 'Ikorodu, Lagos',
      purpose: 'cooperative',
      joinMode: 'open',
      description:
        'Ikorodu garment makers pooling together as a registered cooperative for LSETF & Federal MSME equipment loans.',
      inviteCode: 'IKD-COOP',
      createdByBusinessId: 'dir_kemi',
      members: [
        {
          businessId: 'dir_kemi',
          studioName: 'Kemi Stitches & Bridals',
          area: 'Ikorodu, Lagos',
          phone: '+2348024411890',
          instagram: '@kemistitches_ikd',
          role: 'admin',
          joinedAt: t1,
        },
        {
          businessId: 'dir_musa',
          studioName: 'Alhaji Musa Kaftan Hub',
          area: 'Ikorodu, Lagos',
          phone: '+2348037765421',
          instagram: '@musakaftanhub',
          role: 'member',
          joinedAt: t2,
        },
        {
          businessId: 'dir_chinedu',
          studioName: 'Chinedu Tailors Studio',
          area: 'Ikorodu, Lagos',
          phone: '+2348078843210',
          role: 'member',
          joinedAt: t2,
        },
      ],
      pinnedNotice: {
        id: 'not_ikorodu_1',
        communityId: 'com_ikorodu_coop',
        title: 'LSETF Cooperative Loan Screening — Saturday 10 AM',
        body: 'Venue: Ikorodu Garage Tailors Hall. Bring your studio RC or business name, NIN, and your monthly Income & Expense PDF statement.',
        tag: 'meeting',
        authorName: 'Kemi Stitches & Bridals',
        createdAt: t3,
      },
      lastMessagePreview: 'We need 4 more active tailors around Ikorodu to complete the cooperative batch.',
      lastMessageAt: t4,
      createdAt: t1,
      updatedAt: t4,
    },
    {
      id: 'com_yaba_bridal',
      name: 'Yaba Aso-Ebi & Bridal Circle',
      area: 'Yaba, Lagos',
      purpose: 'general',
      joinMode: 'invite_only',
      description:
        'Invite-only circle for bridal & aso-ebi studios sharing overflow beading, embroidery, and urgent fitting support.',
      inviteCode: 'YABA-SEW',
      createdByBusinessId: 'dir_tola',
      members: [
        {
          businessId: 'dir_tola',
          studioName: 'Tola Bridals',
          area: 'Yaba, Lagos',
          phone: '+2348091124578',
          instagram: '@tolabridals',
          role: 'admin',
          joinedAt: t2,
        },
        {
          businessId: 'dir_nneka',
          studioName: 'Nneka Stitches',
          area: 'Surulere, Lagos',
          phone: '+2348053390211',
          instagram: '@nnekastitches',
          role: 'member',
          joinedAt: t3,
        },
      ],
      pinnedNotice: {
        id: 'not_yaba_1',
        communityId: 'com_yaba_bridal',
        title: 'Use code YABA-SEW to invite trusted bridal peers',
        body: 'Share invite code YABA-SEW with tailors you personally vouch for.',
        tag: 'update',
        authorName: 'Tola Bridals',
        createdAt: t3,
      },
      lastMessagePreview: 'Anyone free to take two emergency bridesmaid dresses for Saturday?',
      lastMessageAt: t4,
      createdAt: t2,
      updatedAt: t4,
    },
    {
      id: 'com_abuja_coop',
      name: 'Abuja Garment Makers Co-op',
      area: 'Wuse / Garki, Abuja',
      purpose: 'cooperative',
      joinMode: 'open',
      description:
        'Abuja tailoring studios collaborating on Federal MSME grants, solar power backups, and bulk fabric sourcing.',
      inviteCode: 'ABJ-COOP',
      createdByBusinessId: 'dir_zainab',
      members: [
        {
          businessId: 'dir_zainab',
          studioName: 'Zainab Modest Wear',
          area: 'Wuse II, Abuja',
          phone: '+2348035512098',
          instagram: '@zainabmodest',
          role: 'admin',
          joinedAt: t2,
        },
      ],
      pinnedNotice: {
        id: 'not_abj_1',
        communityId: 'com_abuja_coop',
        title: 'SMEDAN Conditional Grant Portal Opens Next Monday',
        body: 'Make sure your studio profile has your phone, area, and CAC/RC number (if registered) ready before applying.',
        tag: 'grant',
        authorName: 'Zainab Modest Wear',
        createdAt: t3,
      },
      lastMessagePreview: 'Solar inverter group quote came in at 15% discount for cooperative members.',
      lastMessageAt: t4,
      createdAt: t2,
      updatedAt: t4,
    },
  ];

  database.communityMessages = [
    {
      id: 'cmsg_1',
      communityId: 'com_official_loans',
      senderBusinessId: 'admin_dioks',
      senderStudioName: 'DIOKS Cooperative Desk',
      senderRole: 'admin',
      body: 'Welcome to DIOKS Loan & Grant Alerts. Important government grant deadlines and cooperative forms will always stay pinned at the top here.',
      createdAt: t2,
    },
    {
      id: 'cmsg_2',
      communityId: 'com_official_loans',
      senderBusinessId: 'dir_kemi',
      senderStudioName: 'Kemi Stitches & Bridals',
      senderRole: 'member',
      body: 'For our Ikorodu cooperative, do unregistered tailors qualify if they join under the cooperative umbrella?',
      createdAt: t3,
    },
    {
      id: 'cmsg_3',
      communityId: 'com_official_loans',
      senderBusinessId: 'admin_dioks',
      senderStudioName: 'DIOKS Cooperative Desk',
      senderRole: 'admin',
      body: 'Yes! Once the cooperative itself is registered, individual members only need their NIN and consistent cashbook records. You can export your 3-month PDF statement straight from Income & expenses.',
      createdAt: t4,
    },
    {
      id: 'cmsg_4',
      communityId: 'com_lekki_guild',
      senderBusinessId: 'biz_adaeze',
      senderStudioName: 'Adaeze Couture',
      senderRole: 'admin',
      body: 'Morning everyone! Sharing the Balogun wholesale supplier list for bridal satin lining and corset boning this week.',
      createdAt: t3,
    },
    {
      id: 'cmsg_5',
      communityId: 'com_lekki_guild',
      senderBusinessId: 'dir_tola',
      senderStudioName: 'Tola Bridals',
      senderRole: 'member',
      body: 'Put me down for 12 yards of bridal satin lining and 2 packs of pearl buttons.',
      createdAt: t5,
    },
    {
      id: 'cmsg_6',
      communityId: 'com_ikorodu_coop',
      senderBusinessId: 'dir_kemi',
      senderStudioName: 'Kemi Stitches & Bridals',
      senderRole: 'admin',
      body: 'We need 4 more active tailors around Ikorodu to complete the cooperative batch.',
      createdAt: t4,
    },
    {
      id: 'cmsg_7',
      communityId: 'com_yaba_bridal',
      senderBusinessId: 'dir_tola',
      senderStudioName: 'Tola Bridals',
      senderRole: 'admin',
      body: 'Anyone free to take two emergency bridesmaid dresses for Saturday?',
      createdAt: t4,
    },
    {
      id: 'cmsg_8',
      communityId: 'com_abuja_coop',
      senderBusinessId: 'dir_zainab',
      senderStudioName: 'Zainab Modest Wear',
      senderRole: 'admin',
      body: 'Solar inverter group quote came in at 15% discount for cooperative members.',
      createdAt: t4,
    },
  ];

  database.communityInvites = [
    {
      id: 'cinv_1',
      communityId: 'com_ikorodu_coop',
      communityName: 'Ikorodu Tailors Cooperative',
      invitedBusinessId: 'biz_adaeze',
      invitedStudioName: 'Adaeze Couture',
      invitedByBusinessId: 'dir_kemi',
      invitedByStudioName: 'Kemi Stitches & Bridals',
      status: 'pending',
      createdAt: t4,
    },
  ];
}


