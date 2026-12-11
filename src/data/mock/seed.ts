import { addDaysISO, toISODate } from '@/lib/date';

import { createStandardCategories } from '../categories';
import { DEFAULT_WHATSAPP_TEMPLATES } from '../whatsappTemplates';
import type {
  AdminConfig,
  AdminUser,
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
  MarketerProfile,
  PayoutRequest,
  Project,
  PromoSlide,
  Referral,
  StaffMember,
  StyleCatalogItem,
  Subscription,
  UserRole,
  WhatsAppTemplate,
} from '../types';

/**
 * Bump when the seeded shape changes: `hydrate()` compares this with the stored
 * database and re-seeds rather than reading a row that no longer has the fields
 * a screen expects. v8 adds Admin and Support operator accounts.
 */
export const MOCK_VERSION = 8;


export interface MockCredential {
  userId: string;
  password: string;
  fullName: string;
  email: string;
  role?: UserRole;
  pendingLocation?: {
    country?: string;
    state?: string;
    town?: string;
    referralCode?: string;
    phoneNumber?: string;
  };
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
  marketers?: MarketerProfile[];
  payoutRequests?: PayoutRequest[];
  staffMembers?: StaffMember[];
  adminUsers?: AdminUser[];
  adminConfig?: AdminConfig;
  promoSlides?: PromoSlide[];
  defaultWhatsAppTemplates?: Array<Pick<WhatsAppTemplate, 'key' | 'label' | 'body'>>;
  styleCatalog?: StyleCatalogItem[];
}


export const DEMO_PASSWORD = 'demo1234';

export const DEMO_ACCOUNTS = [
  { key: 'trialing', email: 'adaeze@dioks.app', label: 'Premium studio', hint: '₦10k/yr · full team (Secretary & Tailor)' },
  { key: 'marketer', email: 'marketer@dioks.app', label: 'Marketer', hint: '2,500 DOIK POINT · referrals & payouts' },
  { key: 'basic', email: 'basic@dioks.app', label: 'Basic studio', hint: '₦3k/yr · measurements, jobs & per-job profit' },
  { key: 'standard', email: 'standard@dioks.app', label: 'Standard studio', hint: '₦5k/yr · Income Tracker, Debtors & PDF/CSV' },
  { key: 'secretary', email: 'secretary@dioks.app', label: 'Staff Secretary', hint: 'Premium team · front desk & books' },
  { key: 'staff', email: 'tailor@dioks.app', label: 'Staff Tailor', hint: 'Premium team · assigned sewing jobs' },
  { key: 'support', email: 'support@dioks.app', label: 'Support Staff', hint: 'Admin portal · assists tailors & views payouts' },
  { key: 'expired', email: 'expired@dioks.app', label: 'Expired', hint: 'Read-only paywall demo' },
  { key: 'new', email: 'new@dioks.app', label: 'Brand new', hint: 'Empty state demo' },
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
      full_length: 58,
      three_quarter_length: 44,
      knee_length: 39,
      shoulder: 15.5,
      short_sleeve_length: 9,
      long_sleeve_length: 23,
      bust: 38,
      waist: 32.5,
      hip: 41,
      shoulder_to_bust: 10.5,
      shoulder_to_under_bust: 14,
      shoulder_to_apex: 10,
      apex_to_apex: 7.5,
    },
    daysAgo: 12,
  },
  {
    customerId: 'cus_2',
    categoryId: 'cat_women_blouse',
    data: {
      blouse_length: 24,
      half_length: 16,
      bust: 36,
      waist: 30,
      hip: 39,
      shoulder: 15,
      long_sleeve_length: 22,
      under_bust: 30,
    },
    daysAgo: 30,
  },
  {
    customerId: 'cus_7',
    categoryId: 'cat_women_skirt',
    data: { waist: 31, hip: 40, full_skirt_length: 40 },
    daysAgo: 18,
  },
  {
    customerId: 'cus_11',
    categoryId: 'cat_women_gown',
    data: { full_length: 57, bust: 37, waist: 31, hip: 41, shoulder: 15 },
    daysAgo: 9,
  },
  {
    customerId: 'cus_12',
    categoryId: 'cat_men_upper_body',
    data: { chest: 42, waist: 36, shoulder: 18.5, long_sleeve_length: 25, shirt_length: 31 },
    daysAgo: 14,
  },
  {
    customerId: 'cus_14',
    categoryId: 'cat_women_blouse',
    data: { blouse_length: 23, bust: 36, waist: 29, shoulder: 14.5, short_sleeve_length: 8.5 },
    daysAgo: 7,
  },
  {
    customerId: 'cus_15',
    categoryId: 'cat_men_lower_body',
    data: { pant_length: 41, waist: 34, hip: 40, thigh: 23, ankle: 15 },
    daysAgo: 11,
  },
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
  prj_11: 48_000,
  prj_12: 55_000,
  prj_13: 70_000,
  prj_14: 40_000,
  prj_15: 28_000,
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

    // Zainab Atelier (Standard Annual demo)
    entry('fin_27', 'biz_standard', 'income', 'job_payment', 'Part payment · Silk Boubou & Scarf', 30_000, currentMonthDayISO(2), {
      projectId: 'prj_11',
      customerId: 'cus_11',
    }),
    entry('fin_28', 'biz_standard', 'income', 'job_payment', 'Full payment · Senator 3-Piece Set', 55_000, currentMonthDayISO(4), {
      projectId: 'prj_12',
      customerId: 'cus_12',
    }),
    entry('fin_29', 'biz_standard', 'income', 'job_payment', 'Part payment · Bridal Shower Gown', 50_000, currentMonthDayISO(5), {
      projectId: 'prj_13',
      customerId: 'cus_13',
      notes: '₦20,000 balance due on follow-up',
    }),
    entry('fin_30', 'biz_standard', 'expense', 'materials', 'Silk satin lining & crystals', 12_000, currentMonthDayISO(3), {
      projectId: 'prj_11',
      customerId: 'cus_11',
    }),
    entry('fin_31', 'biz_standard', 'expense', 'outside_work', 'Senator cuff embroidery', 6_000, currentMonthDayISO(4), {
      projectId: 'prj_12',
      customerId: 'cus_12',
    }),

    // Kemi Stitches (Basic Annual demo — per-job payments & expenses)
    entry('fin_32', 'biz_basic', 'income', 'job_payment', 'Deposit · Choir Robe Set (Qty 5)', 25_000, currentMonthDayISO(2), {
      projectId: 'prj_14',
      customerId: 'cus_14',
    }),
    entry('fin_33', 'biz_basic', 'expense', 'materials', 'Satin trim & collar interfacing', 9_000, currentMonthDayISO(3), {
      projectId: 'prj_14',
      customerId: 'cus_14',
    }),
    entry('fin_34', 'biz_basic', 'expense', 'outside_work', 'Outside overlocking (5 robes)', 4_000, currentMonthDayISO(4), {
      projectId: 'prj_14',
      customerId: 'cus_14',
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
    country: 'Nigeria',
    state: 'Lagos',
    town: 'Lekki',
    socialMedia: { instagram: '@adaezecouture', tiktok: '@adaezecouture' },
    referralCode: 'DIOKS-ADAE',
    doikCoins: 1500,
    discoverableInDirectory: true,
  });

  const b2: BusinessProfile = business({
    id: 'biz_expired',
    userId: 'usr_expired',
    businessName: 'Bola Threads',
    whatsappNumber: '+2348059876543',
    email: 'expired@dioks.app',
    address: 'Ring Road, Ibadan',
    country: 'Nigeria',
    state: 'Oyo',
    town: 'Ibadan',
    referralCode: 'DIOKS-BOLA',
    doikCoins: 0,
  });

  const b3: BusinessProfile = business({
    id: 'biz_standard',
    userId: 'usr_standard',
    businessName: 'Zainab Atelier',
    whatsappNumber: '+2348035512098',
    phoneNumber: '+2348035512098',
    email: 'standard@dioks.app',
    address: 'Wuse II, Abuja',
    country: 'Nigeria',
    state: 'FCT Abuja',
    town: 'Wuse II',
    socialMedia: { instagram: '@zainabatelier' },
    referralCode: 'DIOKS-STD1',
    doikCoins: 1000,
    discoverableInDirectory: true,
  });

  const b4: BusinessProfile = business({
    id: 'biz_basic',
    userId: 'usr_basic',
    businessName: 'Kemi Stitches',
    whatsappNumber: '+2348024411890',
    phoneNumber: '+2348024411890',
    email: 'basic@dioks.app',
    address: 'Ikorodu, Lagos',
    country: 'Nigeria',
    state: 'Lagos',
    town: 'Ikorodu',
    socialMedia: { instagram: '@kemistitches' },
    referralCode: 'DIOKS-BAS1',
    doikCoins: 500,
    discoverableInDirectory: true,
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
    // Standard demo studio (Zainab Atelier)
    customer(11, b3.id, 'Amina Yusuf', '+2348034455667', { gender: 'female' }),
    customer(12, b3.id, 'Sadiq Bello', '+2348056677889', { gender: 'male' }),
    customer(13, b3.id, 'Hauwa Musa', '+2348078899001', { gender: 'female', birthday: mmdd(5) }),
    // Basic demo studio (Kemi Stitches)
    customer(14, b4.id, 'Tolu Adebayo', '+2348023344556', { gender: 'female', birthday: mmdd(4) }),
    customer(15, b4.id, 'Segun Ogunleye', '+2348095566778', { gender: 'male' }),
  ];

  const marketers: MarketerProfile[] = [
    {
      id: 'mkt_amaka',
      userId: 'usr_marketer',
      fullName: 'Amaka Nwosu',
      email: 'marketer@dioks.app',
      phoneNumber: '+2348065543210',
      country: 'Nigeria',
      state: 'Lagos',
      town: 'Yaba',
      referralCode: 'DIOKS-MKT1',
      doikPoints: 2500,
      bankName: 'Guaranty Trust Bank (GTBank)',
      accountNumber: '0123456789',
      accountName: 'Amaka Nwosu',
      createdAt: stamp(-45),
      updatedAt: stamp(-2),
    },
    {
      id: 'mkt_kwame',
      userId: 'usr_kwame',
      fullName: 'Kwame Mensah',
      email: 'kwame.mkt@dioks.app',
      phoneNumber: '+233244112233',
      country: 'Ghana',
      state: 'Greater Accra',
      town: 'Accra',
      referralCode: 'DIOKS-GH01',
      doikPoints: 1000,
      bankName: 'Ecobank Ghana',
      accountNumber: '1441002298',
      accountName: 'Kwame Mensah',
      createdAt: stamp(-20),
      updatedAt: stamp(-3),
    },
  ];

  const payoutRequests: PayoutRequest[] = [
    {
      id: 'pay_1',
      marketerId: 'mkt_amaka',
      marketerName: 'Amaka Nwosu',
      marketerEmail: 'marketer@dioks.app',
      pointsRequested: 1500,
      amountNgn: 1500,
      bankName: 'Guaranty Trust Bank (GTBank)',
      accountNumber: '0123456789',
      accountName: 'Amaka Nwosu',
      status: 'paid',
      paystackReference: 'PSK-TRF-882410',
      note: 'First batch settlement',
      requestedAt: stamp(-14),
      processedAt: stamp(-13),
    },
    {
      id: 'pay_2',
      marketerId: 'mkt_amaka',
      marketerName: 'Amaka Nwosu',
      marketerEmail: 'marketer@dioks.app',
      pointsRequested: 2000,
      amountNgn: 2000,
      bankName: 'Guaranty Trust Bank (GTBank)',
      accountNumber: '0123456789',
      accountName: 'Amaka Nwosu',
      status: 'pending',
      note: 'Yaba & Surulere field activations',
      requestedAt: stamp(-1),
    },
  ];

  const referrals: Referral[] = [
    {
      id: 'ref_1',
      referrerBusinessId: b1.id,
      inviteeBusinessName: 'Nneka Stitches',
      inviteeLocation: 'Surulere, Lagos',
      joinedAt: stamp(-24),
      status: 'subscribed',
    },
    {
      id: 'ref_2',
      referrerBusinessId: b1.id,
      inviteeBusinessName: 'Tola Bridals',
      inviteeLocation: 'Yaba, Lagos',
      joinedAt: stamp(-6),
      status: 'trial',
    },
    {
      id: 'ref_3',
      referrerBusinessId: 'mkt_amaka',
      referrerMarketerId: 'mkt_amaka',
      inviteeBusinessName: 'Kemi Stitches & Bridals',
      inviteeLocation: 'Ikorodu, Lagos',
      joinedAt: stamp(-18),
      status: 'subscribed',
    },
    {
      id: 'ref_4',
      referrerBusinessId: 'mkt_amaka',
      referrerMarketerId: 'mkt_amaka',
      inviteeBusinessName: 'Tunde Bespoke',
      inviteeLocation: 'Ikeja, Lagos',
      joinedAt: stamp(-10),
      status: 'subscribed',
    },
    {
      id: 'ref_5',
      referrerBusinessId: 'mkt_amaka',
      referrerMarketerId: 'mkt_amaka',
      inviteeBusinessName: 'Zainab Modest Wear',
      inviteeLocation: 'Wuse II, FCT Abuja',
      joinedAt: stamp(-3),
      status: 'trial',
    },
    {
      id: 'ref_6',
      referrerBusinessId: 'mkt_kwame',
      referrerMarketerId: 'mkt_kwame',
      inviteeBusinessName: 'Osu Kente Atelier',
      inviteeLocation: 'Accra, Greater Accra · Ghana',
      joinedAt: stamp(-11),
      status: 'subscribed',
    },
  ];

  const staffMembers: StaffMember[] = [
    {
      id: 'stf_tunde',
      businessId: b1.id,
      userId: 'usr_staff_tailor',
      fullName: 'Tunde Bello',
      email: 'tailor@dioks.app',
      phoneNumber: '+2348081112233',
      role: 'tailor',
      active: true,
      createdAt: stamp(-20),
      updatedAt: stamp(-20),
    },
    {
      id: 'stf_chisom',
      businessId: b1.id,
      userId: 'usr_staff_sec',
      fullName: 'Chisom Eze',
      email: 'secretary@dioks.app',
      phoneNumber: '+2348092223344',
      role: 'secretary',
      active: true,
      createdAt: stamp(-15),
      updatedAt: stamp(-15),
    },
  ];

  const projects: Project[] = [
    project(1, b1.id, 'cus_1', 'Wedding gown', 'in_progress', 5, {
      categoryId: 'cat_women_gown',
      description: 'Ivory duchess satin, corset bodice, cathedral train.',
      instructions: 'Beading on the bodice only. Pick-up 4pm Saturday.',
      quantity: 1,
      unitPrice: 120_000,
      amountCharged: 120_000,
      assignedStaffId: 'stf_tunde',
      assignedStaffName: 'Tunde Bello',
    }),
    project(2, b1.id, 'cus_2', 'Aso-ebi set (6 yards)', 'pending', 12, {
      categoryId: 'cat_women_blouse',
      proposedStartAt: iso(4),
      description: 'Coral lace with matching gele.',
      quantity: 1,
      unitPrice: 45_000,
      amountCharged: 45_000,
      assignedStaffId: 'stf_tunde',
      assignedStaffName: 'Tunde Bello',
    }),
    project(3, b1.id, 'cus_3', 'Kaftan', 'completed', -2, {
      instructions: 'Awaiting customer pick-up.',
      quantity: 1,
      unitPrice: 35_000,
      amountCharged: 35_000,
    }),
    project(4, b1.id, 'cus_4', 'Two-piece suit', 'delivered', -10, {
      collectedAt: iso(-9),
      quantity: 1,
      unitPrice: 65_000,
      amountCharged: 65_000,
    }),
    project(5, b1.id, 'cus_5', 'Bridesmaid dress', 'archived', -40, {
      collectedAt: iso(-38),
      quantity: 1,
      unitPrice: 40_000,
      amountCharged: 40_000,
    }),
    project(6, b1.id, 'cus_6', 'Corporate shirt', 'pending', -1, {
      notes: 'Fabric delivered late.',
      quantity: 2,
      unitPrice: 9_000,
      amountCharged: 18_000,
    }),
    project(7, b1.id, 'cus_1', 'Ankara jumpsuit', 'in_progress', 2, {
      quantity: 1,
      unitPrice: 32_000,
      amountCharged: 32_000,
      assignedStaffId: 'stf_tunde',
      assignedStaffName: 'Tunde Bello',
    }),
    project(8, b1.id, 'cus_2', 'Agbada set', 'completed', 1, {
      quantity: 1,
      unitPrice: 85_000,
      amountCharged: 85_000,
    }),
    project(9, b2.id, 'cus_7', 'School uniform batch', 'in_progress', 4, {
      quantity: 10,
      unitPrice: 5_400,
      amountCharged: 54_000,
    }),
    project(10, b2.id, 'cus_8', 'Blouse', 'pending', 9, {
      quantity: 1,
      unitPrice: 15_000,
      amountCharged: 15_000,
    }),
    // Standard demo studio jobs
    project(11, b3.id, 'cus_11', 'Silk Boubou & Scarf', 'in_progress', 4, {
      categoryId: 'cat_women_gown',
      quantity: 1,
      unitPrice: 48_000,
      amountCharged: 48_000,
    }),
    project(12, b3.id, 'cus_12', 'Senator 3-Piece Set', 'completed', -1, {
      categoryId: 'cat_men_upper_body',
      quantity: 1,
      unitPrice: 55_000,
      amountCharged: 55_000,
    }),
    project(13, b3.id, 'cus_13', 'Bridal Shower Gown', 'delivered', -7, {
      categoryId: 'cat_women_gown',
      collectedAt: iso(-6),
      quantity: 1,
      unitPrice: 70_000,
      amountCharged: 70_000,
    }),
    // Basic demo studio jobs
    project(14, b4.id, 'cus_14', 'Choir Robe Set', 'in_progress', 6, {
      categoryId: 'cat_women_blouse',
      description: '5 identical choir robes with gold collar trim.',
      quantity: 5,
      unitPrice: 8_000,
      amountCharged: 40_000,
    }),
    project(15, b4.id, 'cus_15', 'Native Trouser & Top', 'pending', 10, {
      categoryId: 'cat_men_lower_body',
      quantity: 1,
      unitPrice: 28_000,
      amountCharged: 28_000,
    }),
  ];

  const subscriptions: Subscription[] = [
    { businessId: b1.id, status: 'trialing', planName: 'Premium Annual', planKey: 'premium', trialEndsAt: stamp(9) },
    {
      businessId: b2.id,
      status: 'expired',
      planName: 'Basic Annual',
      planKey: 'basic',
      trialEndsAt: stamp(-30),
      currentPeriodEnd: stamp(-5),
    },
    {
      businessId: b3.id,
      status: 'active',
      planName: 'Standard Annual',
      planKey: 'standard',
      trialEndsAt: stamp(-40),
      currentPeriodEnd: stamp(340),
    },
    {
      businessId: b4.id,
      status: 'active',
      planName: 'Basic Annual',
      planKey: 'basic',
      trialEndsAt: stamp(-25),
      currentPeriodEnd: stamp(350),
    },
  ];

  const credentials: MockCredential[] = [
    { userId: 'usr_adaeze', email: 'adaeze@dioks.app', password: DEMO_PASSWORD, fullName: 'Adaeze Okafor', role: 'tailor' },
    { userId: 'usr_standard', email: 'standard@dioks.app', password: DEMO_PASSWORD, fullName: 'Zainab Abdullahi', role: 'tailor' },
    { userId: 'usr_basic', email: 'basic@dioks.app', password: DEMO_PASSWORD, fullName: 'Kemi Adebayo', role: 'tailor' },
    { userId: 'usr_expired', email: 'expired@dioks.app', password: DEMO_PASSWORD, fullName: 'Bola Adeyemi', role: 'tailor' },
    { userId: 'usr_new', email: 'new@dioks.app', password: DEMO_PASSWORD, fullName: 'New Tailor', role: 'tailor' },
    { userId: 'usr_marketer', email: 'marketer@dioks.app', password: DEMO_PASSWORD, fullName: 'Amaka Nwosu', role: 'marketer' },
    { userId: 'usr_kwame', email: 'kwame.mkt@dioks.app', password: DEMO_PASSWORD, fullName: 'Kwame Mensah', role: 'marketer' },
    { userId: 'usr_staff_tailor', email: 'tailor@dioks.app', password: DEMO_PASSWORD, fullName: 'Tunde Bello', role: 'staff' },
    { userId: 'usr_staff_sec', email: 'secretary@dioks.app', password: DEMO_PASSWORD, fullName: 'Chisom Eze', role: 'staff' },
    { userId: 'usr_support', email: 'support@dioks.app', password: DEMO_PASSWORD, fullName: 'Ngozi Support', role: 'support' },
  ];

  const adminUsers: AdminUser[] = [
    {
      id: 'adm_primary',
      userId: 'usr_admin',
      fullName: 'DIOKS System Admin',
      email: 'admin@dioks.app',
      role: 'admin',
      active: true,
      isPrimary: true,
      createdAt: stamp(-60),
      updatedAt: stamp(-60),
    },
    {
      id: 'adm_support_1',
      userId: 'usr_support',
      fullName: 'Ngozi Support',
      email: 'support@dioks.app',
      role: 'support',
      active: true,
      createdAt: stamp(-10),
      updatedAt: stamp(-10),
    },
  ];

  const database: MockDatabase = {
    version: MOCK_VERSION,
    businesses: [b1, b2, b3, b4],
    subscriptions,
    settings: [settingsFor(b1.id), settingsFor(b2.id), settingsFor(b3.id), settingsFor(b4.id)],
    whatsappTemplates: [
      ...whatsappTemplatesFor(b1.id),
      ...whatsappTemplatesFor(b2.id),
      ...whatsappTemplatesFor(b3.id),
      ...whatsappTemplatesFor(b4.id),
    ],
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
    marketers,
    payoutRequests,
    staffMembers,
    adminUsers,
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


