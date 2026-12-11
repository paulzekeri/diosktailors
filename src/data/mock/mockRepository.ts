import { storage } from '@/lib/storage';

import { daysUntil, nextOccurrence, toISODate } from '@/lib/date';
import { formatStudioLocation } from '@/lib/locations';
import { canTransition, isOverdue } from '@/lib/projectStatus';
import { matchesCustomerQuery } from '@/lib/search';
import { isSubscriptionActive } from '@/lib/subscription';
import {
  PLAN_NAMES,
  maxStaffSeatsForPlan,
  planPriceNgn,
  planSupportsStaff,
  referralBonusForPlan,
  resolvePlanKey,
} from '@/features/plans/entitlements';
import { RepositoryError, type ProjectFilter, type Repository } from '../repository';
import type {
  AdminConfig,
  AdminRole,
  AdminUser,
  AuthSession,
  BusinessProfile,
  BusinessSettings,
  Category,
  CategoryMeasurement,
  Community,
  CommunityInvite,
  CommunityMember,
  CommunityMessage,
  CommunityNoticeTag,
  Customer,
  DiscoverableTailor,
  FinanceEntry,
  MarketerProfile,
  NewAdminUser,
  NewBusinessProfile,
  NewCategoryMeasurement,
  NewCommunityInput,
  NewCustomer,
  NewFinanceEntry,
  NewPayoutRequest,
  NewProject,
  NewStaffMember,
  NewStyleCatalogItem,
  PayoutRequest,
  PayoutStatus,
  PlanKey,
  Project,
  ProjectStatus,
  PromoSlide,
  Referral,
  Reminder,
  SignInInput,
  SignUpInput,
  StaffMember,
  StaffRole,
  StyleCatalogItem,
  Subscription,
  SubscriptionStatus,
  WhatsAppTemplate,
} from '../types';
import {
  createSeedDatabase,
  MOCK_VERSION,
  seedBusinessDefaults,
  seedCategoryMeasurements,
  seedCommunityData,
  seedFinanceData,
  seedStandardCategories,
  type MockDatabase,
} from './seed';
import { orderedCategories } from '../categories';
import { DEFAULT_WHATSAPP_TEMPLATES } from '../whatsappTemplates';


const DB_KEY = 'dioks.mock.db.v1';
const SESSION_KEY = 'dioks.mock.session.v1';
const LATENCY_MIN = 350;
const LATENCY_MAX = 700;

let db: MockDatabase | null = null;
let session: AuthSession | null = null;
let hydrated = false;

const uid = (prefix: string) => `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
const nowISO = () => new Date().toISOString();

const sleep = () =>
  new Promise<void>((resolve) => {
    const ms = LATENCY_MIN + Math.random() * (LATENCY_MAX - LATENCY_MIN);
    setTimeout(resolve, ms);
  });

async function hydrate(): Promise<void> {
  if (hydrated) return;
  const [rawDb, rawSession] = await Promise.all([
    storage.getItem(DB_KEY),
    storage.getItem(SESSION_KEY),
  ]);

  if (rawDb) {
    try {
      const parsed = JSON.parse(rawDb) as MockDatabase;
      db = parsed.version === MOCK_VERSION ? parsed : createSeedDatabase();
    } catch {
      db = createSeedDatabase();
    }
  } else {
    db = createSeedDatabase();
  }

  // Upgrade older cached browser stores seamlessly with seeded collections.
  if (db && (!db.financeEntries || db.financeEntries.length === 0)) {
    seedFinanceData(db);
  }
  if (db && (!db.communities || db.communities.length === 0)) {
    seedCommunityData(db);
  }
  if (db) {
    db.marketers = db.marketers ?? [];
    db.payoutRequests = db.payoutRequests ?? [];
    db.staffMembers = db.staffMembers ?? [];
    db.adminUsers = db.adminUsers ?? [];
  }

  let migratedNames = false;
  if (db?.communities) {
    for (const com of db.communities) {
      if (com.id === 'com_lekki_guild' && com.name === 'Lekki & Island Couture Guild') {
        com.name = 'Lekki & Island Couture Group';
        migratedNames = true;
      }
      for (const member of com.members) {
        if (member.businessId === 'dir_chinedu' && member.studioName === 'Chinedu Tailors Guild') {
          member.studioName = 'Chinedu Tailors Studio';
          migratedNames = true;
        }
      }
    }
  }
  if (db?.communityDirectory) {
    for (const tailor of db.communityDirectory) {
      if (tailor.businessId === 'dir_chinedu' && tailor.studioName === 'Chinedu Tailors Guild') {
        tailor.studioName = 'Chinedu Tailors Studio';
        migratedNames = true;
      }
    }
  }

  try {
    session = rawSession ? (JSON.parse(rawSession) as AuthSession) : null;
  } catch {
    session = null;
  }
  hydrated = true;

  if (!rawDb || migratedNames) await persistDb();
}

async function persistDb(): Promise<void> {
  if (!db) return;
  await storage.setItem(DB_KEY, JSON.stringify(db));
}

async function persistSession(): Promise<void> {
  if (session) {
    await storage.setItem(SESSION_KEY, JSON.stringify(session));
  } else {
    await storage.removeItem(SESSION_KEY);
  }
}

function requireDb(): MockDatabase {
  if (!db) throw new RepositoryError('unknown', 'Mock database not hydrated');
  return db;
}

function requireBusinessId(): string {
  const businessId = session?.businessId;
  if (!businessId) throw new RepositoryError('not_authenticated', 'No business profile yet');
  return businessId;
}

function subscriptionFor(businessId: string): Subscription {
  const database = requireDb();
  const found = database.subscriptions.find((s) => s.businessId === businessId);
  if (found) return found;
  const created: Subscription = {
    businessId,
    status: 'trialing',
    planName: 'Basic Annual',
    planKey: 'basic',
    trialEndsAt: new Date(Date.now() + 14 * 86_400_000).toISOString(),
  };
  database.subscriptions.push(created);
  return created;
}

/** Settings row for a business, created on first read (mirrors a DB default row). */
function settingsFor(businessId: string): BusinessSettings {
  const database = requireDb();
  const found = database.settings.find((row) => row.businessId === businessId);
  if (found) return found;

  const created: BusinessSettings = {
    businessId,
    remindersEnabled: true,
    reminderTime: '08:00',
    theme: 'light',
    updatedAt: nowISO(),
  };
  database.settings.push(created);
  return created;
}

function adminConfigFor(database: MockDatabase): AdminConfig {
  if (!database.adminConfig) {
    database.adminConfig = {
      subscriptionPriceNgn: 3000,
      basicPriceNgn: 3000,
      standardPriceNgn: 5000,
      premiumPriceNgn: 10000,
      premiumProPriceNgn: 15000,
      subscriptionDays: 365,
      trialDays: 14,
      referralBonusCoins: 500,
      basicReferralBonusCoins: 500,
      standardReferralBonusCoins: 1000,
      premiumReferralBonusCoins: 2000,
      premiumProReferralBonusCoins: 2500,
      coinRedemptionThreshold: 3000,
      minPayoutPoints: 2000,
      maxStaffSeats: 3,
      premiumProMaxStaffSeats: 9,
      defaultAdminReferralCode: 'DIOKS-ADMIN',
      promoEnabled: true,
      promoCampaignVersion: 'v1',
      styleCatalogEnabled: false,
      supportWhatsAppNumber: '+2348031234567',
      updatedAt: nowISO(),
    };
  } else {
    const cfg = database.adminConfig;
    if (cfg.basicPriceNgn === undefined) cfg.basicPriceNgn = cfg.subscriptionPriceNgn ?? 3000;
    if (cfg.standardPriceNgn === undefined) cfg.standardPriceNgn = 5000;
    if (cfg.premiumPriceNgn === undefined) cfg.premiumPriceNgn = 10000;
    if (cfg.premiumProPriceNgn === undefined) cfg.premiumProPriceNgn = 15000;
    if (cfg.basicReferralBonusCoins === undefined) cfg.basicReferralBonusCoins = cfg.referralBonusCoins ?? 500;
    if (cfg.standardReferralBonusCoins === undefined) cfg.standardReferralBonusCoins = 1000;
    if (cfg.premiumReferralBonusCoins === undefined) cfg.premiumReferralBonusCoins = 2000;
    if (cfg.premiumProReferralBonusCoins === undefined) cfg.premiumProReferralBonusCoins = 2500;
    if (cfg.minPayoutPoints === undefined) cfg.minPayoutPoints = 2000;
    if (cfg.maxStaffSeats === undefined) cfg.maxStaffSeats = 3;
    if (cfg.premiumProMaxStaffSeats === undefined) cfg.premiumProMaxStaffSeats = 9;
    if (cfg.styleCatalogEnabled === undefined) cfg.styleCatalogEnabled = false;
    if (cfg.supportWhatsAppNumber === undefined) cfg.supportWhatsAppNumber = '+2348031234567';
  }
  return database.adminConfig;
}

function promoSlidesFor(database: MockDatabase): PromoSlide[] {
  if (!database.promoSlides) {
    database.promoSlides = [
      {
        id: 'promo_1',
        badge: 'DOIK POINT REWARDS',
        title: 'Refer Tailors & Earn Free Renewals',
        subtitle:
          'Earn 500 to 2,500 DOIK POINT per tailor who subscribes (Basic 500 · Standard 1,000 · Premium 2,000 · Premium Pro 2,500). Redeem points for free renewals or bank payouts!',
        emoji: '🪙',
        gradient: 'linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%)',
        active: true,
        order: 1,
      },
      {
        id: 'promo_2',
        badge: 'ONE-TAP DEBTORS',
        title: 'Never Lose Track of Balances',
        subtitle:
          'View customers owing you money, send direct WhatsApp balance reminders, and log part payments & job expenses per outfit.',
        emoji: '👥',
        gradient: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
        active: true,
        order: 2,
      },
      {
        id: 'promo_3',
        badge: 'JOB FINANCE & TEAM',
        title: 'Track Job Profit & Assign Tailors',
        subtitle:
          'Price bulk orders by quantity, track outside weaving or tailor pay per job, and manage your studio team cleanly.',
        emoji: '📈',
        gradient: 'linear-gradient(135deg, #d97706 0%, #f59e0b 100%)',
        active: true,
        order: 3,
      },
    ];
  }
  return database.promoSlides;
}

function seedStyleCatalog(database: MockDatabase): StyleCatalogItem[] {
  if (database.styleCatalog === undefined) {
    const baseTime = '2026-11-18T10:00:00.000Z';
    database.styleCatalog = [
      {
        id: 'sty_ankara_gown',
        businessId: 'biz_adaeze',
        title: 'Emerald Silk & Ankara Mermaid Gown',
        categoryId: 'cat_women_gown',
        categoryName: 'Gown',
        gender: 'female',
        imageUrl: 'sample:ankara_gown',
        basePriceNgn: 65000,
        turnaroundDays: 7,
        fabricNotes: '3 yards duchess silk + 4 yards Ankara wax print, full boning lining.',
        featured: true,
        createdAt: baseTime,
        updatedAt: baseTime,
      },
      {
        id: 'sty_senator_suit',
        businessId: 'biz_adaeze',
        title: 'Ivory Geometric Senator Two-Piece',
        categoryId: 'cat_men_upper_body',
        categoryName: 'Upper Body Measurements',
        gender: 'male',
        imageUrl: 'sample:senator_suit',
        basePriceNgn: 42000,
        turnaroundDays: 5,
        fabricNotes: '4 yards crisp 7-star cashmere cotton with tonal chest embroidery.',
        featured: true,
        createdAt: '2026-11-17T10:00:00.000Z',
        updatedAt: '2026-11-17T10:00:00.000Z',
      },
      {
        id: 'sty_asoebi_lace',
        businessId: 'biz_adaeze',
        title: 'Champagne Beaded Lace Asoebi',
        categoryId: 'cat_women_gown',
        categoryName: 'Gown',
        gender: 'female',
        imageUrl: 'sample:asoebi_lace',
        basePriceNgn: 85000,
        turnaroundDays: 10,
        fabricNotes: '4 yards beaded French tulle lace with structured corset & draped skirt.',
        featured: true,
        createdAt: '2026-11-16T10:00:00.000Z',
        updatedAt: '2026-11-16T10:00:00.000Z',
      },
      {
        id: 'sty_mens_suit',
        businessId: 'biz_adaeze',
        title: 'Charcoal Double-Breasted Suit',
        categoryId: 'cat_men_upper_body',
        categoryName: 'Upper Body Measurements',
        gender: 'male',
        imageUrl: 'sample:mens_suit',
        basePriceNgn: 120000,
        turnaroundDays: 14,
        fabricNotes: '3.5 yards Super 130s wool, full canvas chest piece, horn buttons.',
        featured: false,
        createdAt: '2026-11-15T10:00:00.000Z',
        updatedAt: '2026-11-15T10:00:00.000Z',
      },
      {
        id: 'sty_emerald_kaftan',
        businessId: 'biz_adaeze',
        title: 'Forest Silk Gold-Trim Kaftan',
        categoryId: 'cat_women_gown',
        categoryName: 'Gown',
        gender: 'female',
        imageUrl: 'sample:emerald_kaftan',
        basePriceNgn: 38000,
        turnaroundDays: 4,
        fabricNotes: '4 yards matte crepe silk with hand-finished gold trim along cuffs and collar.',
        featured: false,
        createdAt: '2026-11-14T10:00:00.000Z',
        updatedAt: '2026-11-14T10:00:00.000Z',
      },
    ];
  }
  return database.styleCatalog;
}

function defaultWhatsAppTemplatesFor(database: MockDatabase) {
  if (!database.defaultWhatsAppTemplates) {
    database.defaultWhatsAppTemplates = DEFAULT_WHATSAPP_TEMPLATES.map((t) => ({
      key: t.key,
      label: t.label,
      body: t.body,
    }));
  }
  return database.defaultWhatsAppTemplates;
}

/**
 * The editable WhatsApp messages, seeded from the domain defaults on first read.
 * Missing keys are **topped up**, so a store created before a new template (R2.2d's
 * `measurement_share`) gains it instead of silently lacking a message.
 */
function whatsappTemplatesFor(businessId: string): WhatsAppTemplate[] {
  const database = requireDb();
  const defaults = defaultWhatsAppTemplatesFor(database);
  const existing = database.whatsappTemplates.filter((row) => row.businessId === businessId);
  const missing = defaults.filter(
    (template) => !existing.some((row) => row.key === template.key),
  );
  if (missing.length === 0) return existing;

  const created: WhatsAppTemplate[] = missing.map((template) => ({
    id: uid('wa'),
    businessId,
    key: template.key,
    label: template.label,
    body: template.body,
    updatedAt: nowISO(),
  }));
  database.whatsappTemplates.push(...created);
  return [...existing, ...created];
}

/** Mirrors the database rule: expired subscriptions may read, never write. */
function assertWritable(businessId: string): void {
  if (!isSubscriptionActive(subscriptionFor(businessId))) {
    throw new RepositoryError('subscription_expired');
  }
}


function requireMarketerId(): string {
  const marketerId = session?.marketerId;
  if (!marketerId) throw new RepositoryError('not_authenticated', 'Marketer session required');
  return marketerId;
}

function assertFullAdmin(): void {
  if (!session) return;
  if (!session.isAdmin || session.adminRole !== 'admin') {
    throw new RepositoryError(
      'read_only',
      'Only a full System Admin has permission for this action.',
    );
  }
}

function assertAdminOrSupport(): void {
  if (!session) return;
  if (!session.isAdmin) {
    throw new RepositoryError('read_only', 'Admin or Support session required.');
  }
}

function sessionFor(userId: string, email: string, fullName: string): AuthSession {
  const database = requireDb();
  if (userId === 'usr_admin') {
    return {
      userId,
      email,
      fullName,
      businessId: null,
      hasProfile: false,
      isAdmin: true,
      adminRole: 'admin',
      role: 'admin',
    };
  }

  const adminOperator = (database.adminUsers ?? []).find((u) => u.userId === userId);
  if (adminOperator) {
    return {
      userId,
      email,
      fullName: adminOperator.fullName,
      businessId: null,
      hasProfile: false,
      isAdmin: true,
      adminRole: adminOperator.role,
      role: adminOperator.role,
    };
  }

  const marketer = (database.marketers ?? []).find((m) => m.userId === userId);
  if (marketer) {
    return {
      userId,
      email,
      fullName: marketer.fullName,
      businessId: null,
      hasProfile: true,
      isAdmin: false,
      role: 'marketer',
      marketerId: marketer.id,
    };
  }

  const staff = (database.staffMembers ?? []).find((s) => s.userId === userId);
  if (staff) {
    return {
      userId,
      email,
      fullName: staff.fullName,
      businessId: staff.businessId,
      hasProfile: true,
      isAdmin: false,
      role: 'staff',
      staffRole: staff.role,
      staffMemberId: staff.id,
    };
  }

  const profile = database.businesses.find((b) => b.userId === userId);
  return {
    userId,
    email,
    fullName,
    businessId: profile?.id ?? null,
    hasProfile: Boolean(profile),
    isAdmin: false,
    role: 'tailor',
    staffRole: 'owner',
  };
}

const REFERRAL_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function isReferralCodeTaken(database: MockDatabase, code: string): boolean {
  const normalised = code.trim().toUpperCase();
  const config = adminConfigFor(database);
  if (config.defaultAdminReferralCode.trim().toUpperCase() === normalised) return true;
  if (database.businesses.some((b) => b.referralCode.trim().toUpperCase() === normalised)) return true;
  if ((database.marketers ?? []).some((m) => m.referralCode.trim().toUpperCase() === normalised)) return true;
  return false;
}

function generateReferralCode(database: MockDatabase): string {
  for (let attempt = 0; attempt < 25; attempt += 1) {
    let suffix = '';
    for (let index = 0; index < 4; index += 1) {
      suffix += REFERRAL_ALPHABET[Math.floor(Math.random() * REFERRAL_ALPHABET.length)];
    }
    const code = `DIOKS-${suffix}`;
    if (!isReferralCodeTaken(database, code)) return code;
  }
  let counter = 1;
  while (counter < 9999) {
    const fallback = `DIOKS-${Date.now().toString(36).slice(-3).toUpperCase()}${counter}`;
    if (!isReferralCodeTaken(database, fallback)) return fallback;
    counter += 1;
  }
  return `DIOKS-${Date.now().toString(36).toUpperCase()}`;
}

function creditReferrerIfTrial(
  database: MockDatabase,
  businessId: string,
  subscribedPlan?: PlanKey,
): void {
  const config = adminConfigFor(database);
  const business = database.businesses.find((b) => b.id === businessId);
  const referral = database.referrals.find(
    (r) =>
      r.status === 'trial' &&
      (r.inviteeBusinessId === businessId ||
        (business && r.inviteeBusinessName === business.businessName)),
  );
  if (!referral) return;

  const sub = database.subscriptions.find((s) => s.businessId === businessId);
  const resolvedPlan = subscribedPlan ?? resolvePlanKey(sub);
  const bonus = referralBonusForPlan(resolvedPlan, config);

  referral.status = 'subscribed';
  referral.subscribedPlan = resolvedPlan;
  referral.pointsAwarded = bonus;

  if (referral.referrerMarketerId) {
    const mIdx = (database.marketers ?? []).findIndex((m) => m.id === referral.referrerMarketerId);
    if (mIdx >= 0 && database.marketers) {
      database.marketers[mIdx] = {
        ...database.marketers[mIdx],
        doikPoints: (database.marketers[mIdx].doikPoints ?? 0) + bonus,
        updatedAt: nowISO(),
      };
    }
    return;
  }

  const rIdx = database.businesses.findIndex((b) => b.id === referral.referrerBusinessId);
  if (rIdx >= 0) {
    const refBiz = database.businesses[rIdx];
    const subscribedCount = database.referrals.filter(
      (r) => r.referrerBusinessId === refBiz.id && r.status === 'subscribed',
    ).length;
    const legacyFallbackPerReferral = config.basicReferralBonusCoins ?? config.referralBonusCoins ?? 500;
    const baseline = refBiz.doikCoins ?? Math.max(0, subscribedCount - 1) * legacyFallbackPerReferral;
    database.businesses[rIdx] = {
      ...refBiz,
      doikCoins: Math.max(0, baseline) + bonus,
      updatedAt: nowISO(),
    };
  }
}

export const mockRepository: Repository = {
  auth: {
    async getSession() {
      await hydrate();
      if (!session) return null;
      const restored = sessionFor(session.userId, session.email, session.fullName);
      session = restored;
      return restored;
    },

    async signIn(input: SignInInput) {
      await sleep();
      await hydrate();
      const database = requireDb();
      const email = input.email.trim().toLowerCase();
      let credential = database.credentials.find((c) => c.email.toLowerCase() === email);

      if (!credential && email === 'admin@dioks.app' && input.password === 'admin123') {
        credential = { userId: 'usr_admin', email: 'admin@dioks.app', password: 'admin123', fullName: 'DIOKS System Admin', role: 'admin' };
      }

      if (!credential || credential.password !== input.password) {
        throw new RepositoryError('invalid_credentials');
      }

      const staffRow = (database.staffMembers ?? []).find((s) => s.userId === credential!.userId);
      if (staffRow && !staffRow.active) {
        throw new RepositoryError(
          'invalid_credentials',
          'Your staff access has been paused by the studio owner.',
        );
      }

      const adminOperator = (database.adminUsers ?? []).find((u) => u.userId === credential!.userId);
      if (adminOperator && !adminOperator.active) {
        throw new RepositoryError(
          'invalid_credentials',
          'Your admin/support access has been paused.',
        );
      }

      session = sessionFor(credential.userId, credential.email, credential.fullName);
      await persistSession();
      return session;
    },

    async signUp(input: SignUpInput) {
      await sleep();
      await hydrate();
      const database = requireDb();
      const email = input.email.trim().toLowerCase();

      if (database.credentials.some((c) => c.email.toLowerCase() === email)) {
        throw new RepositoryError('email_taken');
      }

      const userId = uid('usr');
      const role = input.role === 'marketer' ? 'marketer' : 'tailor';
      const fullName = input.fullName.trim();

      database.credentials.push({
        userId,
        email,
        password: input.password,
        fullName,
        role,
        pendingLocation: {
          country: input.country?.trim() || 'Nigeria',
          state: input.state?.trim() || '',
          town: input.town?.trim() || '',
          referralCode: input.referralCode?.trim().toUpperCase() || undefined,
          phoneNumber: input.phoneNumber?.trim() || undefined,
        },
      });

      if (role === 'marketer') {
        database.marketers = database.marketers ?? [];
        const createdMarketer: MarketerProfile = {
          id: uid('mkt'),
          userId,
          fullName,
          email,
          phoneNumber: input.phoneNumber?.trim() || '+2348000000000',
          country: input.country?.trim() || 'Nigeria',
          state: input.state?.trim() || 'Lagos',
          town: input.town?.trim() || 'Lagos',
          referralCode: generateReferralCode(database),
          doikPoints: 0,
          createdAt: nowISO(),
          updatedAt: nowISO(),
        };
        database.marketers.push(createdMarketer);
        await persistDb();

        session = {
          userId,
          email,
          fullName,
          businessId: null,
          hasProfile: true,
          isAdmin: false,
          role: 'marketer',
          marketerId: createdMarketer.id,
        };
        await persistSession();
        return session;
      }

      await persistDb();
      session = {
        userId,
        email,
        fullName,
        businessId: null,
        hasProfile: false,
        isAdmin: false,
        role: 'tailor',
        staffRole: 'owner',
      };
      await persistSession();
      return session;
    },

    async signOut() {
      await hydrate();
      session = null;
      await persistSession();
    },

    async requestPasswordReset(email: string) {
      await sleep();
      await hydrate();
      const database = requireDb();
      database.credentials.some((c) => c.email.toLowerCase() === email.trim().toLowerCase());
    },

    async resetPassword(token: string, password: string) {
      await sleep();
      await hydrate();
      if (token.length < 6 || password.length < 8) {
        throw new RepositoryError('unknown', 'invalid_reset_token');
      }
      const database = requireDb();
      const first = database.credentials[0];
      if (first) {
        first.password = password;
        await persistDb();
      }
    },
  },

  business: {
    async create(input: NewBusinessProfile) {
      await sleep();
      await hydrate();
      const current = session;
      if (!current) throw new RepositoryError('not_authenticated');
      const database = requireDb();

      if (database.businesses.some((business) => business.userId === current.userId)) {
        throw new RepositoryError('profile_exists');
      }

      const config = adminConfigFor(database);
      const cred = database.credentials.find((c) => c.userId === current.userId);
      const pending = cred?.pendingLocation;

      const country = input.country?.trim() || pending?.country || 'Nigeria';
      const state = input.state?.trim() || pending?.state || '';
      const town = input.town?.trim() || pending?.town || '';
      const rawCode = input.referrerCode?.trim().toUpperCase() || pending?.referralCode || config.defaultAdminReferralCode;

      const referrerMarketer = (database.marketers ?? []).find(
        (m) => m.referralCode.trim().toUpperCase() === rawCode,
      );
      const referrerBiz = referrerMarketer
        ? undefined
        : database.businesses.find((b) => b.referralCode.trim().toUpperCase() === rawCode) ||
          database.businesses.find((b) => b.referralCode.trim().toUpperCase() === config.defaultAdminReferralCode) ||
          database.businesses[0];

      const created: BusinessProfile = {
        id: uid('biz'),
        userId: current.userId,
        businessName: input.businessName.trim(),
        whatsappNumber: input.whatsappNumber,
        phoneNumber: input.phoneNumber || pending?.phoneNumber,
        email: input.email ?? current.email,
        logoUrl: input.logoUrl,
        address: input.address || (town && state ? `${town}, ${state}` : undefined),
        country,
        state: state || undefined,
        town: town || undefined,
        socialMedia: input.socialMedia,
        registrationInfo: input.registrationInfo,
        preferredUnit: input.preferredUnit,
        referralCode: generateReferralCode(database),
        doikCoins: 0,
        timezone: country === 'Ghana' ? 'Africa/Accra' : 'Africa/Lagos',
        discoverableInDirectory: input.discoverableInDirectory ?? false,
        createdAt: nowISO(),
        updatedAt: nowISO(),
      };
      database.businesses.push(created);

      const locLabel = formatStudioLocation({ country, state, town, address: created.address });
      if (referrerMarketer) {
        database.referrals.push({
          id: uid('ref'),
          referrerBusinessId: referrerMarketer.id,
          referrerMarketerId: referrerMarketer.id,
          inviteeBusinessId: created.id,
          inviteeBusinessName: created.businessName,
          inviteeLocation: locLabel,
          joinedAt: nowISO(),
          status: 'trial',
        });
      } else if (referrerBiz && referrerBiz.id !== created.id) {
        database.referrals.push({
          id: uid('ref'),
          referrerBusinessId: referrerBiz.id,
          inviteeBusinessId: created.id,
          inviteeBusinessName: created.businessName,
          inviteeLocation: locLabel,
          joinedAt: nowISO(),
          status: 'trial',
        });
      }

      // Trial starts the moment the profile exists (configured by admin trialDays).
      database.subscriptions.push({
        businessId: created.id,
        status: 'trialing',
        planName: 'Basic Annual',
        planKey: 'basic',
        trialEndsAt: new Date(Date.now() + config.trialDays * 86_400_000).toISOString(),
      });

      seedBusinessDefaults(database, created.id);
      whatsappTemplatesFor(created.id);

      await persistDb();
      session = {
        ...current,
        businessId: created.id,
        hasProfile: true,
        role: 'tailor',
        staffRole: 'owner',
      };
      await persistSession();
      return created;
    },

    async get() {
      await hydrate();
      const businessId = requireBusinessId();
      const database = requireDb();
      const profile = database.businesses.find((b) => b.id === businessId);
      if (!profile) throw new RepositoryError('not_found');
      if (profile.doikCoins === undefined) {
        const config = adminConfigFor(database);
        const subscribedCount = database.referrals.filter(
          (r) => r.referrerBusinessId === businessId && r.status === 'subscribed',
        ).length;
        profile.doikCoins = subscribedCount * config.referralBonusCoins;
      }
      return profile;
    },

    async save(patch: Partial<BusinessProfile>) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      const database = requireDb();
      const index = database.businesses.findIndex((b) => b.id === businessId);
      if (index < 0) throw new RepositoryError('not_found');

      const updated: BusinessProfile = {
        ...database.businesses[index],
        ...patch,
        id: businessId,
        updatedAt: nowISO(),
      };
      database.businesses[index] = updated;
      await persistDb();
      return updated;
    },
  },

  settings: {
    async get() {
      await hydrate();
      const businessId = requireBusinessId();
      return settingsFor(businessId);
    },

    async save(patch: Partial<BusinessSettings>) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      const patchKeys = Object.keys(patch);
      const isThemeOnly = patchKeys.length > 0 && patchKeys.every((key) => key === 'theme');
      if (!isThemeOnly) {
        assertWritable(businessId);
      }
      const database = requireDb();

      const current = settingsFor(businessId);
      const updated: BusinessSettings = { ...current, ...patch, businessId, updatedAt: nowISO() };
      const index = database.settings.findIndex((row) => row.businessId === businessId);
      if (index >= 0) database.settings[index] = updated;
      else database.settings.push(updated);

      await persistDb();
      return updated;
    },
  },

  whatsapp: {
    async list() {
      await hydrate();
      const businessId = requireBusinessId();
      return whatsappTemplatesFor(businessId);
    },

    async save(template: WhatsAppTemplate) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      whatsappTemplatesFor(businessId);

      const saved: WhatsAppTemplate = { ...template, businessId, updatedAt: nowISO() };
      const index = database.whatsappTemplates.findIndex(
        (row) => row.businessId === businessId && row.key === template.key,
      );
      if (index >= 0) database.whatsappTemplates[index] = { ...database.whatsappTemplates[index], ...saved };
      else database.whatsappTemplates.push(saved);

      await persistDb();
      return index >= 0 ? database.whatsappTemplates[index] : saved;
    },
  },

  referrals: {
    async list() {
      await hydrate();
      const businessId = requireBusinessId();
      const database = requireDb();
      return database.referrals
        .filter((referral) => referral.referrerBusinessId === businessId)
        .sort((a, b) => b.joinedAt.localeCompare(a.joinedAt));
    },

    async listPayouts() {
      await hydrate();
      const businessId = requireBusinessId();
      const database = requireDb();
      return (database.payoutRequests ?? [])
        .filter((p) => p.marketerId === businessId)
        .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
    },

    async requestPayout(input: NewPayoutRequest) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      const database = requireDb();
      const config = adminConfigFor(database);
      database.businesses = database.businesses ?? [];
      database.payoutRequests = database.payoutRequests ?? [];

      const bIndex = database.businesses.findIndex((b) => b.id === businessId);
      if (bIndex < 0) throw new RepositoryError('not_found');
      const biz = database.businesses[bIndex];
      const currentCoins = biz.doikCoins ?? 0;
      const minPts = config.minPayoutPoints ?? 2000;
      const pts = Math.floor(Number(input.pointsRequested) || 0);

      if (pts < minPts) {
        throw new RepositoryError(
          'unknown',
          `Minimum withdrawal is ${minPts.toLocaleString()} DOIK POINT.`,
        );
      }
      if (pts > currentCoins) {
        throw new RepositoryError(
          'unknown',
          `Insufficient balance. You have ${currentCoins.toLocaleString()} DOIK POINT available.`,
        );
      }

      const created: PayoutRequest = {
        id: uid('pay'),
        marketerId: biz.id,
        marketerName: `${biz.businessName} (Tailor Studio)`,
        marketerEmail: biz.email || session?.email || 'studio@dioks.app',
        pointsRequested: pts,
        amountNgn: pts,
        bankName: input.bankName.trim(),
        accountNumber: input.accountNumber.trim(),
        accountName: input.accountName.trim(),
        cryptoWalletAddress: input.cryptoWalletAddress?.trim() || undefined,
        status: 'pending',
        note: input.note?.trim() || undefined,
        requestedAt: nowISO(),
      };

      database.businesses[bIndex] = {
        ...biz,
        doikCoins: currentCoins - pts,
        updatedAt: nowISO(),
      };
      database.payoutRequests.unshift(created);
      await persistDb();
      return created;
    },
  },

  account: {
    async requestDeletion() {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      const database = requireDb();

      const current = settingsFor(businessId);
      const index = database.settings.findIndex((row) => row.businessId === businessId);
      const scheduledFor = toISODate(new Date(Date.now() + 30 * 86_400_000));
      const updated: BusinessSettings = { ...current, deletionRequestedAt: nowISO(), updatedAt: nowISO() };
      if (index >= 0) database.settings[index] = updated;
      else database.settings.push(updated);

      await persistDb();
      return { scheduledFor };
    },

    async cancelDeletion() {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      const database = requireDb();

      const current = settingsFor(businessId);
      const index = database.settings.findIndex((row) => row.businessId === businessId);
      const updated: BusinessSettings = { ...current, deletionRequestedAt: undefined, updatedAt: nowISO() };
      if (index >= 0) database.settings[index] = updated;
      else database.settings.push(updated);

      await persistDb();
    },
  },

  customers: {
    async list(query?: string) {
      await hydrate();
      const businessId = requireBusinessId();
      const database = requireDb();

      return database.customers
        .filter((c) => c.businessId === businessId && !c.deletedAt)
        .filter((c) => matchesCustomerQuery(c, query ?? ''))
        .sort((a, b) => a.fullName.localeCompare(b.fullName));
    },

    async get(id: string) {
      await hydrate();
      const businessId = requireBusinessId();
      const database = requireDb();
      const found = database.customers.find((c) => c.id === id && c.businessId === businessId);
      if (!found) throw new RepositoryError('not_found');
      return found;
    },

    async create(input: NewCustomer) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();

      const created: Customer = {
        ...input,
        id: uid('cus'),
        businessId,
        createdAt: nowISO(),
        updatedAt: nowISO(),
      };
      database.customers.push(created);
      await persistDb();
      return created;
    },

    async update(id: string, patch: Partial<Customer>) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      const index = database.customers.findIndex((c) => c.id === id && c.businessId === businessId);
      if (index < 0) throw new RepositoryError('not_found');

      const updated: Customer = {
        ...database.customers[index],
        ...patch,
        id,
        businessId,
        updatedAt: nowISO(),
      };
      database.customers[index] = updated;
      await persistDb();
      return updated;
    },

    async softDelete(id: string) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      const found = database.customers.find((c) => c.id === id && c.businessId === businessId);
      if (!found) throw new RepositoryError('not_found');
      found.deletedAt = nowISO();
      found.updatedAt = nowISO();
      await persistDb();
    },

    async restore(id: string) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      const found = database.customers.find((c) => c.id === id && c.businessId === businessId);
      if (!found) throw new RepositoryError('not_found');
      found.deletedAt = undefined;
      found.updatedAt = nowISO();
      await persistDb();
    },

    async listDeleted() {
      await hydrate();
      const businessId = requireBusinessId();
      const database = requireDb();
      return database.customers
        .filter((c) => c.businessId === businessId && c.deletedAt)
        .sort((a, b) => (b.deletedAt ?? '').localeCompare(a.deletedAt ?? ''));
    },

    /**
     * "Delete now" (trash / danger zone). Cascades like the foreign keys will in
     * P10: the customer's measurements and projects go with them. Live customers
     * are refused — the bin is the only path to a permanent delete.
     */
    async purge(id: string) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();

      const found = database.customers.find((c) => c.id === id && c.businessId === businessId);
      if (!found) throw new RepositoryError('not_found');
      if (!found.deletedAt) throw new RepositoryError('unknown', 'Customer must be in the trash first');

      database.customers = database.customers.filter((c) => c.id !== id);
      database.categoryMeasurements = database.categoryMeasurements.filter((m) => m.customerId !== id);
      database.projects = database.projects.filter((p) => p.customerId !== id);
      database.financeEntries = (database.financeEntries ?? []).filter((f) => f.customerId !== id);

      await persistDb();
    },
  },

  /**
   * Garment catalogue (R2.2a). A standard row (`businessId: null`) is read-only to
   * every business — the same rule the P10 RLS policy enforces in the database.
   */
  categories: {
    async list() {
      await hydrate();
      const businessId = requireBusinessId();
      const database = requireDb();
      seedStandardCategories(database);
      return orderedCategories(
        database.categories.filter(
          (category) => category.businessId === null || category.businessId === businessId,
        ),
      );
    },

    async save(category: Category) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      seedStandardCategories(database);

      // The platform catalogue is the admin's (P14). A `null` business is standard,
      // so it is refused; anything else is stamped with the caller's business.
      if (category.businessId === null) throw new RepositoryError('read_only');

      const saved: Category = { ...category, businessId };
      const index = database.categories.findIndex((row) => row.id === saved.id);
      if (index >= 0) {
        database.categories[index] = saved;
      } else {
        database.categories.push(saved);
      }
      await persistDb();
      return saved;
    },

    async archive(id: string) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      seedStandardCategories(database);

      const found = database.categories.find((category) => category.id === id);
      if (!found) throw new RepositoryError('not_found');
      if (found.businessId === null) throw new RepositoryError('read_only');

      // Soft delete only: the numbers already saved against this garment stay put.
      found.archivedAt = nowISO();
      await persistDb();
    },
  },

  measurements: {
    /** R2.2 — every garment this customer has numbers for. */
    async listByCustomer(customerId: string) {
      await hydrate();
      const businessId = requireBusinessId();
      const database = requireDb();
      seedCategoryMeasurements(database);
      return database.categoryMeasurements
        .filter((row) => row.customerId === customerId && row.businessId === businessId)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },

    async get(customerId: string, categoryId: string) {
      await hydrate();
      const businessId = requireBusinessId();
      const database = requireDb();
      seedCategoryMeasurements(database);
      return (
        database.categoryMeasurements.find(
          (row) =>
            row.customerId === customerId &&
            row.categoryId === categoryId &&
            row.businessId === businessId,
        ) ?? null
      );
    },

    /**
     * Upsert — "one editable measurement per customer + garment". Saving the same
     * garment twice edits the row; it never adds a second one (the unique key the
     * P10 table will carry).
     */
    async save(input: NewCategoryMeasurement) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      seedCategoryMeasurements(database);

      const customer = database.customers.find(
        (row) => row.id === input.customerId && row.businessId === businessId,
      );
      if (!customer) throw new RepositoryError('not_found');

      // A tailor may only measure with their own categories or the standard ones.
      const category = database.categories.find(
        (row) => row.id === input.categoryId && (row.businessId === null || row.businessId === businessId),
      );
      if (!category) throw new RepositoryError('not_found');

      const existing = database.categoryMeasurements.find(
        (row) => row.customerId === input.customerId && row.categoryId === input.categoryId,
      );

      if (existing) {
        existing.data = input.data;
        existing.unit = input.unit;
        existing.notes = input.notes;
        existing.updatedAt = nowISO();
        await persistDb();
        return existing;
      }

      const created: CategoryMeasurement = {
        id: uid('cm'),
        businessId,
        customerId: input.customerId,
        categoryId: input.categoryId,
        data: input.data,
        unit: input.unit,
        notes: input.notes,
        updatedAt: nowISO(),
      };
      database.categoryMeasurements.push(created);
      await persistDb();
      return created;
    },

    async remove(customerId: string, categoryId: string) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();

      const before = database.categoryMeasurements.length;
      database.categoryMeasurements = database.categoryMeasurements.filter(
        (row) =>
          !(row.customerId === customerId && row.categoryId === categoryId && row.businessId === businessId),
      );
      if (database.categoryMeasurements.length === before) throw new RepositoryError('not_found');
      await persistDb();
    },
  },

  projects: {
    async list(filter: ProjectFilter = 'active') {
      await hydrate();
      const businessId = requireBusinessId();
      const database = requireDb();
      const scoped = database.projects.filter((p) => p.businessId === businessId);

      const filtered = scoped.filter((p) => {
        switch (filter) {
          case 'active':
            return p.status === 'pending' || p.status === 'in_progress' || p.status === 'completed';
          case 'scheduled':
            return p.status === 'pending' && Boolean(p.proposedStartAt);
          case 'pending':
            return p.status === 'pending';
          case 'in_progress':
            return p.status === 'in_progress';
          /** Derived, not a status: past its delivery date and not yet delivered/archived. */
          case 'overdue':
            return isOverdue(p);
          case 'completed':
            return p.status === 'completed';
          case 'delivered':
            return p.status === 'delivered';
          case 'archived':
            return p.status === 'archived';
          case 'all':
            return true;
        }
      });

      if (filter === 'scheduled') {
        return filtered.sort(
          (a, b) =>
            (a.proposedStartAt ?? '').localeCompare(b.proposedStartAt ?? '') ||
            a.expectedDeliveryAt.localeCompare(b.expectedDeliveryAt),
        );
      }

      return filtered.sort((a, b) => a.expectedDeliveryAt.localeCompare(b.expectedDeliveryAt));
    },

    async byCustomer(customerId: string) {
      await hydrate();
      const businessId = requireBusinessId();
      const database = requireDb();
      return database.projects
        .filter((p) => p.businessId === businessId && p.customerId === customerId)
        .sort((a, b) => b.expectedDeliveryAt.localeCompare(a.expectedDeliveryAt));
    },

    async get(id: string) {
      await hydrate();
      const businessId = requireBusinessId();
      const database = requireDb();
      const found = database.projects.find((p) => p.id === id && p.businessId === businessId);
      if (!found) throw new RepositoryError('not_found');
      return found;
    },

    async create(input: NewProject) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();

      const created: Project = {
        id: uid('prj'),
        businessId,
        customerId: input.customerId,
        name: input.name,
        categoryId: input.categoryId,
        status: input.status ?? 'pending',
        orderReceivedAt: input.orderReceivedAt,
        proposedStartAt: input.proposedStartAt,
        expectedDeliveryAt: input.expectedDeliveryAt,
        collectedAt: input.collectedAt,
        description: input.description,
        instructions: input.instructions,
        notes: input.notes,
        quantity: input.quantity ?? 1,
        unitPrice: input.unitPrice,
        amountCharged: input.amountCharged,
        assignedStaffId: input.assignedStaffId,
        assignedStaffName: input.assignedStaffName,
        attachments: [],
        createdAt: nowISO(),
        updatedAt: nowISO(),
      };
      database.projects.push(created);

      const initialList =
        input.initialPayments && input.initialPayments.length > 0
          ? input.initialPayments.filter((item) => item.amount > 0)
          : input.depositPaid && input.depositPaid > 0
            ? [{ amount: input.depositPaid, entryDate: input.orderReceivedAt || toISODate(new Date()) }]
            : [];

      if (initialList.length > 0) {
        database.financeEntries = database.financeEntries ?? [];
        let runningPaid = 0;
        for (const item of initialList) {
          const isFull = Boolean(input.amountCharged && runningPaid === 0 && item.amount >= input.amountCharged);
          const isBalance = Boolean(input.amountCharged && runningPaid > 0 && runningPaid + item.amount >= input.amountCharged);
          const label = isFull ? 'Full payment' : isBalance ? 'Balance payment' : 'Part payment';
          runningPaid += item.amount;
          database.financeEntries.push({
            id: uid('fin'),
            businessId,
            type: 'income',
            source: 'job_payment',
            title: `${label} · ${created.name}`,
            amount: item.amount,
            entryDate: item.entryDate || input.orderReceivedAt || toISODate(new Date()),
            projectId: created.id,
            customerId: created.customerId,
            notes: item.notes || undefined,
            createdAt: nowISO(),
            updatedAt: nowISO(),
          });
        }
      }

      await persistDb();
      return created;
    },

    async update(id: string, patch: Partial<Project>) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      const index = database.projects.findIndex((p) => p.id === id && p.businessId === businessId);
      if (index < 0) throw new RepositoryError('not_found');

      const updated: Project = {
        ...database.projects[index],
        ...patch,
        id,
        businessId,
        updatedAt: nowISO(),
      };
      database.projects[index] = updated;
      await persistDb();
      return updated;
    },

    async setStatus(id: string, status: ProjectStatus) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      const index = database.projects.findIndex((p) => p.id === id && p.businessId === businessId);
      if (index < 0) throw new RepositoryError('not_found');

      const current = database.projects[index];
      if (!canTransition(current.status, status)) {
        // Same rule the Postgres trigger will enforce in P10: the UI only offers
        // legal moves, and the data layer refuses anything else.
        throw new RepositoryError(
          'invalid_transition',
          `Cannot move a job from ${current.status} to ${status}.`,
        );
      }

      const updated: Project = {
        ...current,
        status,
        collectedAt:
          status === 'delivered' && !current.collectedAt ? toISODate(new Date()) : current.collectedAt,
        updatedAt: nowISO(),
      };
      database.projects[index] = updated;
      await persistDb();
      return updated;
    },
  },

  reminders: {
    async due(windowDays = 7) {
      await hydrate();
      const businessId = requireBusinessId();
      const database = requireDb();
      const today = new Date();
      const items: Reminder[] = [];

      const customersById = new Map(
        database.customers.filter((c) => c.businessId === businessId).map((c) => [c.id, c]),
      );

      database.projects
        .filter((p) => p.businessId === businessId && (p.status === 'pending' || p.status === 'in_progress'))
        .forEach((p) => {
          const customer = customersById.get(p.customerId);
          if (p.status === 'pending' && p.proposedStartAt) {
            const startDays = daysUntil(p.proposedStartAt, today);
            if (startDays <= windowDays) {
              items.push({
                id: `start_${p.id}`,
                kind: 'start',
                customerId: p.customerId,
                customerName: customer?.fullName ?? 'Customer',
                projectId: p.id,
                projectName: p.name,
                dueOn: p.proposedStartAt,
                daysUntil: startDays,
                phoneE164: customer?.whatsappE164 ?? customer?.phoneE164 ?? '',
              });
            }
          }

          const days = daysUntil(p.expectedDeliveryAt, today);
          if (days > windowDays) return;
          items.push({
            id: `delivery_${p.id}`,
            kind: 'delivery',
            customerId: p.customerId,
            customerName: customer?.fullName ?? 'Customer',
            projectId: p.id,
            projectName: p.name,
            dueOn: p.expectedDeliveryAt,
            daysUntil: days,
            phoneE164: customer?.whatsappE164 ?? customer?.phoneE164 ?? '',
          });
        });

      const pushCustomerDate = (kind: 'birthday' | 'anniversary', customerId: string, isoDate?: string) => {
        if (!isoDate) return;
        const customer = customersById.get(customerId);
        if (!customer || customer.deletedAt) return;
        const next = nextOccurrence(isoDate, today);
        const days = daysUntil(toISODate(next), today);
        if (days > windowDays) return;
        items.push({
          id: `${kind}_${customerId}`,
          kind,
          customerId,
          customerName: customer.fullName,
          dueOn: toISODate(next),
          daysUntil: days,
          phoneE164: customer.whatsappE164 ?? customer.phoneE164,
        });
      };

      customersById.forEach((c) => {
        pushCustomerDate('birthday', c.id, c.birthday);
        pushCustomerDate('anniversary', c.id, c.anniversary);
      });

      return items.sort((a, b) => a.daysUntil - b.daysUntil);
    },
  },

  subscription: {
    async get() {
      await hydrate();
      const businessId = requireBusinessId();
      return subscriptionFor(businessId);
    },

    /**
     * Annual renewal across Basic (₦3,000), Standard (₦5,000), and Premium (₦10,000),
     * payable via Paystack or redeemed using DOIK POINT.
     */
    async renew(options?: { useDoikCoins?: boolean; planKey?: PlanKey }) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      const database = requireDb();
      const config = adminConfigFor(database);
      const current = subscriptionFor(businessId);
      const targetPlan: PlanKey = options?.planKey ?? resolvePlanKey(current);
      const requiredPoints =
        targetPlan === 'basic'
          ? config.coinRedemptionThreshold ?? config.basicPriceNgn ?? 3000
          : planPriceNgn(targetPlan, config);

      const bIndex = database.businesses.findIndex((b) => b.id === businessId);
      if (bIndex >= 0) {
        const bProfile = database.businesses[bIndex];
        let currentCoins = bProfile.doikCoins;
        if (currentCoins === undefined) {
          const subscribedCount = database.referrals.filter(
            (r) => r.referrerBusinessId === businessId && r.status === 'subscribed',
          ).length;
          currentCoins = subscribedCount * config.referralBonusCoins;
        }

        if (options?.useDoikCoins) {
          if (currentCoins < requiredPoints) {
            throw new RepositoryError(
              'unknown',
              `You need at least ${requiredPoints.toLocaleString()} DOIK POINT to redeem the ${PLAN_NAMES[targetPlan]} annual renewal. Your current balance is ${currentCoins.toLocaleString()} DOIK POINT.`,
            );
          }
          database.businesses[bIndex] = {
            ...bProfile,
            doikCoins: currentCoins - requiredPoints,
            updatedAt: nowISO(),
          };
        }
      }

      const renewed: Subscription = {
        ...current,
        status: 'active',
        planKey: targetPlan,
        planName: `${PLAN_NAMES[targetPlan]} Annual`,
        currentPeriodEnd: new Date(Date.now() + config.subscriptionDays * 86_400_000).toISOString(),
      };

      const index = database.subscriptions.findIndex((row) => row.businessId === businessId);
      if (index >= 0) database.subscriptions[index] = renewed;
      else database.subscriptions.push(renewed);

      creditReferrerIfTrial(database, businessId, targetPlan);

      await persistDb();
      return renewed;
    },

    async startCheckout() {
      await sleep();
      // Phase 13 replaces this with a Paystack checkout URL from an Edge Function.
      return { url: 'https://paystack.com/mock-checkout' };
    },

    async topUpPoints(amount: number) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      const database = requireDb();
      const config = adminConfigFor(database);
      const bIndex = database.businesses.findIndex((b) => b.id === businessId);
      if (bIndex < 0) throw new RepositoryError('not_found');

      const profile = database.businesses[bIndex];
      let currentCoins = profile.doikCoins;
      if (currentCoins === undefined) {
        const subscribedCount = database.referrals.filter(
          (r) => r.referrerBusinessId === businessId && r.status === 'subscribed',
        ).length;
        currentCoins = subscribedCount * config.referralBonusCoins;
      }

      const added = Math.max(0, Math.floor(amount));
      if (added <= 0) {
        throw new RepositoryError('unknown', 'Please specify a valid top-up amount');
      }

      const newTotal = currentCoins + added;
      database.businesses[bIndex] = {
        ...profile,
        doikCoins: newTotal,
        updatedAt: nowISO(),
      };
      await persistDb();
      return { doikCoins: newTotal, added };
    },
  },

  finance: {
    async list() {
      await hydrate();
      const businessId = requireBusinessId();
      const database = requireDb();
      seedFinanceData(database);
      return (database.financeEntries ?? [])
        .filter((entry) => entry.businessId === businessId)
        .sort((a, b) => {
          const byDate = b.entryDate.localeCompare(a.entryDate);
          return byDate !== 0 ? byDate : b.createdAt.localeCompare(a.createdAt);
        });
    },

    async create(input: NewFinanceEntry) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      seedFinanceData(database);

      const created: FinanceEntry = {
        ...input,
        id: uid('fin'),
        businessId,
        createdAt: nowISO(),
        updatedAt: nowISO(),
      };
      database.financeEntries.push(created);
      await persistDb();
      return created;
    },

    async update(id: string, patch: Partial<FinanceEntry>) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      seedFinanceData(database);

      const index = database.financeEntries.findIndex((row) => row.id === id && row.businessId === businessId);
      if (index < 0) throw new RepositoryError('not_found');

      const updated: FinanceEntry = {
        ...database.financeEntries[index],
        ...patch,
        id,
        businessId,
        updatedAt: nowISO(),
      };
      database.financeEntries[index] = updated;
      await persistDb();
      return updated;
    },

    async remove(id: string) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      seedFinanceData(database);

      const before = database.financeEntries.length;
      database.financeEntries = database.financeEntries.filter(
        (row) => !(row.id === id && row.businessId === businessId),
      );
      if (database.financeEntries.length === before) throw new RepositoryError('not_found');
      await persistDb();
    },

    async recordProjectPayment(input) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      seedFinanceData(database);

      const index = database.projects.findIndex((p) => p.id === input.projectId && p.businessId === businessId);
      if (index < 0) throw new RepositoryError('not_found');

      const current = database.projects[index];
      const nextCharged = input.amountCharged !== undefined ? input.amountCharged : current.amountCharged;
      const shouldDeliver = Boolean(input.markDelivered && canTransition(current.status, 'delivered'));

      const updatedProject: Project = {
        ...current,
        amountCharged: nextCharged,
        status: shouldDeliver ? 'delivered' : current.status,
        collectedAt:
          shouldDeliver && !current.collectedAt ? toISODate(new Date()) : current.collectedAt,
        updatedAt: nowISO(),
      };
      database.projects[index] = updatedProject;

      const incomingPayments =
        input.payments && input.payments.length > 0
          ? input.payments.filter((item) => item.amount > 0)
          : input.amount > 0
            ? [{ amount: input.amount, entryDate: input.entryDate, notes: input.notes }]
            : [];

      let createdEntry: FinanceEntry | undefined;
      if (incomingPayments.length > 0) {
        let alreadyPaid = database.financeEntries
          .filter(
            (row) =>
              row.businessId === businessId &&
              row.type === 'income' &&
              row.source === 'job_payment' &&
              row.projectId === current.id,
          )
          .reduce((sum, row) => sum + row.amount, 0);

        for (const item of incomingPayments) {
          const label =
            nextCharged && alreadyPaid + item.amount >= nextCharged
              ? alreadyPaid === 0
                ? 'Full payment'
                : 'Balance payment'
              : 'Part payment';

          alreadyPaid += item.amount;

          createdEntry = {
            id: uid('fin'),
            businessId,
            type: 'income',
            source: 'job_payment',
            title: `${label} · ${current.name}`,
            amount: item.amount,
            entryDate: item.entryDate,
            projectId: current.id,
            customerId: current.customerId,
            notes: item.notes || undefined,
            createdAt: nowISO(),
            updatedAt: nowISO(),
          };
          database.financeEntries.push(createdEntry);
        }
      }

      await persistDb();
      return { project: updatedProject, entry: createdEntry };
    },
  },

  community: {
    async list() {
      await hydrate();
      const businessId = requireBusinessId();
      const database = requireDb();
      seedCommunityData(database);

      return [...database.communities].sort((a, b) => {
        const aJoined = a.members.some((m) => m.businessId === businessId) ? 1 : 0;
        const bJoined = b.members.some((m) => m.businessId === businessId) ? 1 : 0;
        if (aJoined !== bJoined) return bJoined - aJoined;
        if (a.purpose === 'official' && b.purpose !== 'official') return -1;
        if (b.purpose === 'official' && a.purpose !== 'official') return 1;
        return (b.lastMessageAt ?? b.updatedAt).localeCompare(a.lastMessageAt ?? a.updatedAt);
      });
    },

    async get(id: string) {
      await hydrate();
      requireBusinessId();
      const database = requireDb();
      seedCommunityData(database);
      const found = database.communities.find((c) => c.id === id);
      if (!found) throw new RepositoryError('not_found');
      return found;
    },

    async messages(communityId: string) {
      await hydrate();
      requireBusinessId();
      const database = requireDb();
      seedCommunityData(database);
      return database.communityMessages
        .filter((msg) => msg.communityId === communityId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },

    async create(input: NewCommunityInput) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      seedCommunityData(database);

      const profile = database.businesses.find((b) => b.id === businessId);
      if (!profile) throw new RepositoryError('not_found');

      const prefix = input.name
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 4) || 'DIOK';
      let suffix = '';
      for (let i = 0; i < 4; i += 1) {
        suffix += REFERRAL_ALPHABET[Math.floor(Math.random() * REFERRAL_ALPHABET.length)];
      }
      const inviteCode = `${prefix}-${suffix}`;
      const stampNow = nowISO();
      const communityId = uid('com');

      const creatorMember: CommunityMember = {
        businessId,
        studioName: profile.businessName,
        area: profile.address,
        phone: profile.whatsappNumber,
        instagram: profile.socialMedia.instagram,
        role: 'admin',
        joinedAt: stampNow,
      };

      const welcomeMsg: CommunityMessage = {
        id: uid('cmsg'),
        communityId,
        senderBusinessId: businessId,
        senderStudioName: profile.businessName,
        senderRole: 'admin',
        body: `${profile.businessName} created ${input.name.trim()}. Share invite code ${inviteCode} to bring other tailors in.`,
        createdAt: stampNow,
      };

      const created: Community = {
        id: communityId,
        name: input.name.trim(),
        area: input.area.trim(),
        purpose: input.purpose,
        joinMode: input.joinMode,
        description: input.description.trim(),
        inviteCode,
        createdByBusinessId: businessId,
        members: [creatorMember],
        lastMessagePreview: welcomeMsg.body,
        lastMessageAt: stampNow,
        createdAt: stampNow,
        updatedAt: stampNow,
      };

      database.communities.unshift(created);
      database.communityMessages.push(welcomeMsg);
      await persistDb();
      return created;
    },

    async join(communityId: string) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      seedCommunityData(database);

      const idx = database.communities.findIndex((c) => c.id === communityId);
      if (idx < 0) throw new RepositoryError('not_found');

      const community = database.communities[idx];
      if (community.members.some((m) => m.businessId === businessId)) return community;

      const hasInvite = database.communityInvites.some(
        (inv) => inv.communityId === communityId && inv.invitedBusinessId === businessId,
      );
      if (community.joinMode === 'invite_only' && !hasInvite) {
        throw new RepositoryError('invalid_transition', 'This group requires an invite code to join.');
      }

      const profile = database.businesses.find((b) => b.id === businessId);
      if (!profile) throw new RepositoryError('not_found');

      const nextMember: CommunityMember = {
        businessId,
        studioName: profile.businessName,
        area: profile.address,
        phone: profile.whatsappNumber,
        instagram: profile.socialMedia.instagram,
        role: 'member',
        joinedAt: nowISO(),
      };

      const updated: Community = {
        ...community,
        members: [...community.members, nextMember],
        updatedAt: nowISO(),
      };
      database.communities[idx] = updated;
      database.communityInvites = database.communityInvites.map((inv) =>
        inv.communityId === communityId && inv.invitedBusinessId === businessId
          ? { ...inv, status: 'accepted' }
          : inv,
      );
      await persistDb();
      return updated;
    },

    async joinByCode(code: string) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      seedCommunityData(database);

      const normalised = code.trim().toUpperCase();
      const idx = database.communities.findIndex((c) => c.inviteCode.toUpperCase() === normalised);
      if (idx < 0) throw new RepositoryError('not_found', 'No community matches that invite code.');

      const community = database.communities[idx];
      if (community.members.some((m) => m.businessId === businessId)) return community;

      const profile = database.businesses.find((b) => b.id === businessId);
      if (!profile) throw new RepositoryError('not_found');

      const updated: Community = {
        ...community,
        members: [
          ...community.members,
          {
            businessId,
            studioName: profile.businessName,
            area: profile.address,
            phone: profile.whatsappNumber,
            instagram: profile.socialMedia.instagram,
            role: 'member',
            joinedAt: nowISO(),
          },
        ],
        updatedAt: nowISO(),
      };
      database.communities[idx] = updated;
      database.communityInvites = database.communityInvites.map((inv) =>
        inv.communityId === community.id && inv.invitedBusinessId === businessId
          ? { ...inv, status: 'accepted' }
          : inv,
      );
      await persistDb();
      return updated;
    },

    async leave(communityId: string) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      seedCommunityData(database);

      const idx = database.communities.findIndex((c) => c.id === communityId);
      if (idx < 0) throw new RepositoryError('not_found');
      const community = database.communities[idx];
      database.communities[idx] = {
        ...community,
        members: community.members.filter((m) => m.businessId !== businessId),
        updatedAt: nowISO(),
      };
      await persistDb();
    },

    async sendMessage(communityId: string, body: string) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      seedCommunityData(database);

      const idx = database.communities.findIndex((c) => c.id === communityId);
      if (idx < 0) throw new RepositoryError('not_found');
      const community = database.communities[idx];
      const member = community.members.find((m) => m.businessId === businessId);
      if (!member) {
        throw new RepositoryError('invalid_transition', 'Join this community before sending messages.');
      }

      const trimmed = body.trim();
      const stampNow = nowISO();
      const msg: CommunityMessage = {
        id: uid('cmsg'),
        communityId,
        senderBusinessId: businessId,
        senderStudioName: member.studioName,
        senderRole: member.role,
        body: trimmed,
        createdAt: stampNow,
      };
      database.communityMessages.push(msg);
      database.communities[idx] = {
        ...community,
        lastMessagePreview: trimmed,
        lastMessageAt: stampNow,
        updatedAt: stampNow,
      };
      await persistDb();
      return msg;
    },

    async pinNotice(communityId: string, input: { title: string; body: string; tag?: CommunityNoticeTag }) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      seedCommunityData(database);

      const idx = database.communities.findIndex((c) => c.id === communityId);
      if (idx < 0) throw new RepositoryError('not_found');
      const community = database.communities[idx];
      const member = community.members.find((m) => m.businessId === businessId);
      if (!member || member.role !== 'admin') {
        throw new RepositoryError('read_only', 'Only group admins can update pinned notices.');
      }

      const stampNow = nowISO();
      const updated: Community = {
        ...community,
        pinnedNotice: {
          id: uid('not'),
          communityId,
          title: input.title.trim(),
          body: input.body.trim(),
          tag: input.tag ?? 'update',
          authorName: member.studioName,
          createdAt: stampNow,
        },
        updatedAt: stampNow,
      };
      database.communities[idx] = updated;
      await persistDb();
      return updated;
    },

    async directory(query = '') {
      await hydrate();
      const businessId = requireBusinessId();
      const database = requireDb();
      seedCommunityData(database);

      const ownDiscoverable: DiscoverableTailor[] = database.businesses
        .filter((b) => b.discoverableInDirectory && b.id !== businessId)
        .map((b) => ({
          businessId: b.id,
          studioName: b.businessName,
          area: b.address ?? 'Lagos',
          whatsappNumber: b.whatsappNumber,
          instagram: b.socialMedia.instagram,
        }));

      const combined = [...ownDiscoverable, ...database.communityDirectory];
      const needle = query.trim().toLowerCase();
      if (!needle) return combined;
      return combined.filter(
        (row) =>
          row.studioName.toLowerCase().includes(needle) ||
          row.area.toLowerCase().includes(needle) ||
          (row.specialty ?? '').toLowerCase().includes(needle) ||
          (row.instagram ?? '').toLowerCase().includes(needle),
      );
    },

    async invites() {
      await hydrate();
      const businessId = requireBusinessId();
      const database = requireDb();
      seedCommunityData(database);
      return database.communityInvites.filter(
        (inv) => inv.invitedBusinessId === businessId || inv.invitedByBusinessId === businessId,
      );
    },

    async sendInvite(communityId: string, targetBusinessId: string) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      seedCommunityData(database);

      const community = database.communities.find((c) => c.id === communityId);
      if (!community) throw new RepositoryError('not_found');
      const sender = database.businesses.find((b) => b.id === businessId);
      if (!sender) throw new RepositoryError('not_found');

      const existing = database.communityInvites.find(
        (inv) =>
          inv.communityId === communityId &&
          inv.invitedBusinessId === targetBusinessId &&
          inv.status === 'pending',
      );
      if (existing) return existing;

      const dirMatch = database.communityDirectory.find((t) => t.businessId === targetBusinessId);
      const bizMatch = database.businesses.find((b) => b.id === targetBusinessId);
      const targetName = dirMatch?.studioName ?? bizMatch?.businessName ?? 'Tailor studio';

      const created: CommunityInvite = {
        id: uid('cinv'),
        communityId,
        communityName: community.name,
        invitedBusinessId: targetBusinessId,
        invitedStudioName: targetName,
        invitedByBusinessId: businessId,
        invitedByStudioName: sender.businessName,
        status: 'pending',
        createdAt: nowISO(),
      };
      database.communityInvites.unshift(created);
      await persistDb();
      return created;
    },
  },

  system: {
    async getConfig() {
      await hydrate();
      const database = requireDb();
      return adminConfigFor(database);
    },

    async listPromos() {
      await hydrate();
      const database = requireDb();
      return promoSlidesFor(database)
        .filter((s) => s.active)
        .sort((a, b) => a.order - b.order);
    },

    async listSupportContacts() {
      await hydrate();
      const database = requireDb();
      return (database.adminUsers ?? []).filter((u) => u.active && u.showOnSupport);
    },
  },

  catalog: {
    async list() {
      await hydrate();
      const businessId = requireBusinessId();
      const database = requireDb();
      return seedStyleCatalog(database)
        .filter((item) => item.businessId === businessId)
        .sort((a, b) => {
          const featDiff = (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
          return featDiff !== 0 ? featDiff : b.createdAt.localeCompare(a.createdAt);
        });
    },

    async create(input: NewStyleCatalogItem) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      const items = seedStyleCatalog(database);
      const now = nowISO();
      const created: StyleCatalogItem = {
        ...input,
        id: uid('sty'),
        businessId,
        createdAt: now,
        updatedAt: now,
      };
      items.unshift(created);
      database.styleCatalog = items;
      await persistDb();
      return created;
    },

    async update(id: string, patch: Partial<StyleCatalogItem>) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      const items = seedStyleCatalog(database);
      const index = items.findIndex((item) => item.id === id && item.businessId === businessId);
      if (index < 0) throw new RepositoryError('not_found');
      const updated: StyleCatalogItem = {
        ...items[index],
        ...patch,
        id,
        businessId,
        updatedAt: nowISO(),
      };
      items[index] = updated;
      database.styleCatalog = items;
      await persistDb();
      return updated;
    },

    async remove(id: string) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      const items = seedStyleCatalog(database);
      const before = items.length;
      database.styleCatalog = items.filter(
        (item) => !(item.id === id && item.businessId === businessId),
      );
      if (database.styleCatalog.length === before) throw new RepositoryError('not_found');
      await persistDb();
    },
  },

  marketer: {
    async getProfile() {
      await hydrate();
      const marketerId = requireMarketerId();
      const database = requireDb();
      const found = (database.marketers ?? []).find((m) => m.id === marketerId);
      if (!found) throw new RepositoryError('not_found');
      return found;
    },

    async updateProfile(patch: Partial<MarketerProfile>) {
      await sleep();
      await hydrate();
      const marketerId = requireMarketerId();
      const database = requireDb();
      database.marketers = database.marketers ?? [];
      const index = database.marketers.findIndex((m) => m.id === marketerId);
      if (index < 0) throw new RepositoryError('not_found');

      const updated: MarketerProfile = {
        ...database.marketers[index],
        ...patch,
        id: marketerId,
        userId: database.marketers[index].userId,
        referralCode: database.marketers[index].referralCode,
        doikPoints: database.marketers[index].doikPoints,
        updatedAt: nowISO(),
      };
      database.marketers[index] = updated;
      await persistDb();
      return updated;
    },

    async listReferrals() {
      await hydrate();
      const marketerId = requireMarketerId();
      const database = requireDb();
      return database.referrals
        .filter((r) => r.referrerMarketerId === marketerId || r.referrerBusinessId === marketerId)
        .sort((a, b) => b.joinedAt.localeCompare(a.joinedAt));
    },

    async listPayouts() {
      await hydrate();
      const marketerId = requireMarketerId();
      const database = requireDb();
      return (database.payoutRequests ?? [])
        .filter((p) => p.marketerId === marketerId)
        .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
    },

    async requestPayout(input: NewPayoutRequest) {
      await sleep();
      await hydrate();
      const marketerId = requireMarketerId();
      const database = requireDb();
      const config = adminConfigFor(database);
      database.marketers = database.marketers ?? [];
      database.payoutRequests = database.payoutRequests ?? [];

      const mIndex = database.marketers.findIndex((m) => m.id === marketerId);
      if (mIndex < 0) throw new RepositoryError('not_found');
      const marketer = database.marketers[mIndex];
      const minPts = config.minPayoutPoints ?? 2000;
      const pts = Math.floor(Number(input.pointsRequested) || 0);

      if (pts < minPts) {
        throw new RepositoryError(
          'unknown',
          `Minimum payout is ${minPts.toLocaleString()} DOIK POINT.`,
        );
      }
      if (pts > marketer.doikPoints) {
        throw new RepositoryError(
          'unknown',
          `Insufficient balance. You have ${marketer.doikPoints.toLocaleString()} DOIK POINT available.`,
        );
      }

      const created: PayoutRequest = {
        id: uid('pay'),
        marketerId: marketer.id,
        marketerName: marketer.fullName,
        marketerEmail: marketer.email,
        pointsRequested: pts,
        amountNgn: pts,
        bankName: input.bankName.trim(),
        accountNumber: input.accountNumber.trim(),
        accountName: input.accountName.trim(),
        cryptoWalletAddress: input.cryptoWalletAddress?.trim() || undefined,
        status: 'pending',
        note: input.note?.trim() || undefined,
        requestedAt: nowISO(),
      };

      database.marketers[mIndex] = {
        ...marketer,
        doikPoints: marketer.doikPoints - pts,
        bankName: created.bankName,
        accountNumber: created.accountNumber,
        accountName: created.accountName,
        cryptoWalletAddress: created.cryptoWalletAddress ?? marketer.cryptoWalletAddress,
        updatedAt: nowISO(),
      };
      database.payoutRequests.unshift(created);
      await persistDb();
      return created;
    },
  },

  staff: {
    async list() {
      await hydrate();
      const businessId = requireBusinessId();
      const database = requireDb();
      return (database.staffMembers ?? [])
        .filter((s) => s.businessId === businessId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },

    async create(input: NewStaffMember) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      const config = adminConfigFor(database);

      const sub = subscriptionFor(businessId);
      const activePlan = resolvePlanKey(sub);
      if (!planSupportsStaff(activePlan, config)) {
        throw new RepositoryError(
          'unknown',
          'Multi-user staff accounts require the Premium or Premium Pro Annual plan (or an Admin-enabled plan).',
        );
      }
      if (session?.staffRole && session.staffRole !== 'owner') {
        throw new RepositoryError('read_only', 'Only the studio owner can add staff accounts.');
      }

      database.staffMembers = database.staffMembers ?? [];
      const activeSeats = database.staffMembers.filter((s) => s.businessId === businessId && s.active).length;
      const maxSeats = maxStaffSeatsForPlan(activePlan, config);
      if (activeSeats >= maxSeats) {
        throw new RepositoryError(
          'unknown',
          activePlan === 'premium'
            ? `Your Premium studio already uses all ${maxSeats} staff seats. Upgrade to Premium Pro for up to ${config.premiumProMaxStaffSeats ?? 9} seats, or deactivate/remove a seat first.`
            : `Your studio already uses all ${maxSeats} staff seats. Deactivate or remove one first.`,
        );
      }

      const email = input.email.trim().toLowerCase();
      if (database.credentials.some((c) => c.email.toLowerCase() === email)) {
        throw new RepositoryError('email_taken');
      }

      const userId = uid('usr_stf');
      const fullName = input.fullName.trim();
      database.credentials.push({
        userId,
        email,
        password: input.password,
        fullName,
        role: 'staff',
      });

      const created: StaffMember = {
        id: uid('stf'),
        businessId,
        userId,
        fullName,
        email,
        phoneNumber: input.phoneNumber?.trim() || undefined,
        role: input.role,
        active: true,
        createdAt: nowISO(),
        updatedAt: nowISO(),
      };
      database.staffMembers.push(created);
      await persistDb();
      return created;
    },

    async updateRole(staffId: string, role: StaffRole) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      if (session?.staffRole && session.staffRole !== 'owner') {
        throw new RepositoryError('read_only', 'Only the studio owner can change staff roles.');
      }
      database.staffMembers = database.staffMembers ?? [];
      const index = database.staffMembers.findIndex(
        (s) => s.id === staffId && s.businessId === businessId,
      );
      if (index < 0) throw new RepositoryError('not_found');

      const updated: StaffMember = {
        ...database.staffMembers[index],
        role,
        updatedAt: nowISO(),
      };
      database.staffMembers[index] = updated;
      await persistDb();
      return updated;
    },

    async toggleActive(staffId: string, active: boolean) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      if (session?.staffRole && session.staffRole !== 'owner') {
        throw new RepositoryError('read_only', 'Only the studio owner can update staff access.');
      }
      database.staffMembers = database.staffMembers ?? [];
      const index = database.staffMembers.findIndex(
        (s) => s.id === staffId && s.businessId === businessId,
      );
      if (index < 0) throw new RepositoryError('not_found');

      const currentMember = database.staffMembers[index];
      if (active && !currentMember.active) {
        const config = adminConfigFor(database);
        const sub = subscriptionFor(businessId);
        const activePlan = resolvePlanKey(sub);
        const maxSeats = maxStaffSeatsForPlan(activePlan, config);
        const activeSeats = database.staffMembers.filter((s) => s.businessId === businessId && s.active).length;
        if (activeSeats >= maxSeats) {
          throw new RepositoryError(
            'unknown',
            `Your studio already uses all ${maxSeats} staff seats. Deactivate another seat or upgrade your plan first.`,
          );
        }
      }

      const updated: StaffMember = {
        ...currentMember,
        active,
        updatedAt: nowISO(),
      };
      database.staffMembers[index] = updated;
      await persistDb();
      return updated;
    },

    async remove(staffId: string) {
      await sleep();
      await hydrate();
      const businessId = requireBusinessId();
      assertWritable(businessId);
      const database = requireDb();
      if (session?.staffRole && session.staffRole !== 'owner') {
        throw new RepositoryError('read_only', 'Only the studio owner can remove staff accounts.');
      }
      database.staffMembers = database.staffMembers ?? [];
      const found = database.staffMembers.find(
        (s) => s.id === staffId && s.businessId === businessId,
      );
      if (!found) throw new RepositoryError('not_found');

      database.staffMembers = database.staffMembers.filter((s) => s.id !== staffId);
      database.credentials = database.credentials.filter((c) => c.userId !== found.userId);
      await persistDb();
    },
  },

  admin: {
    async listTailors() {
      await hydrate();
      assertAdminOrSupport();
      const database = requireDb();
      const config = adminConfigFor(database);
      return database.businesses.map((b) => {
        const sub = database.subscriptions.find((s) => s.businessId === b.id);
        const refCount = database.referrals.filter(
          (r) => r.referrerBusinessId === b.id && r.status === 'subscribed',
        ).length;
        const doikCoins = b.doikCoins ?? refCount * config.referralBonusCoins;
        return {
          ...b,
          doikCoins,
          subscription: sub,
          referralCount: refCount,
        };
      });
    },

    async resetTailorPassword(userId: string, newPassword: string) {
      await sleep();
      await hydrate();
      assertAdminOrSupport();
      const database = requireDb();
      const cred = database.credentials.find((c) => c.userId === userId);
      if (!cred) throw new RepositoryError('not_found');
      cred.password = newPassword;
      await persistDb();
    },

    async updateTailorCoins(businessId: string, coins: number) {
      await sleep();
      await hydrate();
      assertFullAdmin();
      const database = requireDb();
      const index = database.businesses.findIndex((b) => b.id === businessId);
      if (index < 0) throw new RepositoryError('not_found');
      const updated = {
        ...database.businesses[index],
        doikCoins: Math.max(0, coins),
        updatedAt: nowISO(),
      };
      database.businesses[index] = updated;
      await persistDb();
      return updated;
    },

    async updateTailorSubscription(
      businessId: string,
      input: { status?: SubscriptionStatus; addDays?: number; planKey?: PlanKey },
    ) {
      await sleep();
      await hydrate();
      assertAdminOrSupport();
      const database = requireDb();
      const current = subscriptionFor(businessId);
      const nextPlanKey = input.planKey ?? resolvePlanKey(current);
      const baseTime =
        current.currentPeriodEnd && new Date(current.currentPeriodEnd).getTime() > Date.now()
          ? new Date(current.currentPeriodEnd).getTime()
          : Date.now();
      const nextPeriodEnd = input.addDays
        ? new Date(baseTime + input.addDays * 86_400_000).toISOString()
        : current.currentPeriodEnd;
      const nextStatus = input.status ?? current.status;

      const updated: Subscription = {
        ...current,
        status: nextStatus,
        planKey: nextPlanKey,
        planName: `${PLAN_NAMES[nextPlanKey]} Annual`,
        currentPeriodEnd: nextPeriodEnd,
      };
      const index = database.subscriptions.findIndex((s) => s.businessId === businessId);
      if (index >= 0) database.subscriptions[index] = updated;
      else database.subscriptions.push(updated);

      if (nextStatus === 'active') {
        creditReferrerIfTrial(database, businessId, nextPlanKey);
      }

      await persistDb();
      return updated;
    },

    async listMarketers() {
      await hydrate();
      assertAdminOrSupport();
      const database = requireDb();
      const marketers = database.marketers ?? [];
      const payouts = database.payoutRequests ?? [];
      return marketers.map((m) => {
        const refs = database.referrals.filter(
          (r) => r.referrerMarketerId === m.id || r.referrerBusinessId === m.id,
        );
        const subscribedCount = refs.filter((r) => r.status === 'subscribed').length;
        const pendingPayoutNgn = payouts
          .filter((p) => p.marketerId === m.id && (p.status === 'pending' || p.status === 'approved'))
          .reduce((sum, p) => sum + p.amountNgn, 0);
        return {
          ...m,
          referralCount: refs.length,
          subscribedCount,
          pendingPayoutNgn,
        };
      });
    },

    async updateMarketerPoints(marketerId: string, points: number) {
      await sleep();
      await hydrate();
      assertFullAdmin();
      const database = requireDb();
      database.marketers = database.marketers ?? [];
      const index = database.marketers.findIndex((m) => m.id === marketerId);
      if (index < 0) throw new RepositoryError('not_found');
      const updated: MarketerProfile = {
        ...database.marketers[index],
        doikPoints: Math.max(0, Math.floor(points)),
        updatedAt: nowISO(),
      };
      database.marketers[index] = updated;
      await persistDb();
      return updated;
    },

    async listPayouts() {
      await hydrate();
      assertAdminOrSupport();
      const database = requireDb();
      return [...(database.payoutRequests ?? [])].sort((a, b) =>
        b.requestedAt.localeCompare(a.requestedAt),
      );
    },

    async processPayout(
      payoutId: string,
      input: { status: PayoutStatus; viaPaystack?: boolean; note?: string },
    ) {
      await sleep();
      await hydrate();
      assertFullAdmin();
      const database = requireDb();
      database.payoutRequests = database.payoutRequests ?? [];
      database.marketers = database.marketers ?? [];

      const index = database.payoutRequests.findIndex((p) => p.id === payoutId);
      if (index < 0) throw new RepositoryError('not_found');

      const existing = database.payoutRequests[index];
      // Refund points if moving from an active request into rejected for the first time
      if (
        input.status === 'rejected' &&
        (existing.status === 'pending' || existing.status === 'approved')
      ) {
        const mIndex = database.marketers.findIndex((m) => m.id === existing.marketerId);
        if (mIndex >= 0) {
          database.marketers[mIndex] = {
            ...database.marketers[mIndex],
            doikPoints: database.marketers[mIndex].doikPoints + existing.pointsRequested,
            updatedAt: nowISO(),
          };
        }
        database.businesses = database.businesses ?? [];
        const bIndex = database.businesses.findIndex((b) => b.id === existing.marketerId);
        if (bIndex >= 0) {
          database.businesses[bIndex] = {
            ...database.businesses[bIndex],
            doikCoins: (database.businesses[bIndex].doikCoins ?? 0) + existing.pointsRequested,
            updatedAt: nowISO(),
          };
        }
      }

      const paystackRef =
        input.status === 'paid' && input.viaPaystack
          ? existing.paystackReference || `PSK-TRF-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
          : existing.paystackReference;

      const updated: PayoutRequest = {
        ...existing,
        status: input.status,
        paystackReference: paystackRef,
        note: input.note ?? existing.note,
        processedAt: input.status === 'paid' || input.status === 'rejected' ? nowISO() : existing.processedAt,
      };
      database.payoutRequests[index] = updated;
      await persistDb();
      return updated;
    },

    async saveGlobalCategory(category: Category) {
      await sleep();
      await hydrate();
      assertFullAdmin();
      const database = requireDb();
      const index = database.categories.findIndex((c) => c.id === category.id);
      const saved: Category = {
        ...category,
        businessId: null,
      };
      if (index >= 0) database.categories[index] = saved;
      else database.categories.push(saved);
      await persistDb();
      return saved;
    },

    async deleteGlobalCategory(categoryId: string) {
      await sleep();
      await hydrate();
      assertFullAdmin();
      const database = requireDb();
      database.categories = database.categories.filter((c) => c.id !== categoryId);
      await persistDb();
    },

    async getConfig() {
      await hydrate();
      const database = requireDb();
      return adminConfigFor(database);
    },

    async saveConfig(patch: Partial<AdminConfig>) {
      await sleep();
      await hydrate();
      assertFullAdmin();
      const database = requireDb();
      const current = adminConfigFor(database);
      const basicPriceNgn = patch.basicPriceNgn ?? patch.subscriptionPriceNgn ?? current.basicPriceNgn;
      const basicReferralBonusCoins =
        patch.basicReferralBonusCoins ??
        patch.referralBonusCoins ??
        current.basicReferralBonusCoins ??
        current.referralBonusCoins;
      const updated: AdminConfig = {
        ...current,
        ...patch,
        basicPriceNgn,
        subscriptionPriceNgn: patch.subscriptionPriceNgn ?? basicPriceNgn,
        basicReferralBonusCoins,
        referralBonusCoins: patch.referralBonusCoins ?? basicReferralBonusCoins,
        updatedAt: nowISO(),
      };
      database.adminConfig = updated;
      await persistDb();
      return updated;
    },

    async listPromos() {
      await hydrate();
      const database = requireDb();
      return [...promoSlidesFor(database)].sort((a, b) => a.order - b.order);
    },

    async savePromo(slide: PromoSlide) {
      await sleep();
      await hydrate();
      assertFullAdmin();
      const database = requireDb();
      const slides = promoSlidesFor(database);
      const index = slides.findIndex((s) => s.id === slide.id);
      if (index >= 0) slides[index] = slide;
      else slides.push(slide);
      database.promoSlides = slides;
      await persistDb();
      return slide;
    },

    async deletePromo(id: string) {
      await sleep();
      await hydrate();
      assertFullAdmin();
      const database = requireDb();
      database.promoSlides = promoSlidesFor(database).filter((s) => s.id !== id);
      await persistDb();
    },

    async listDefaultWhatsAppTemplates() {
      await hydrate();
      const database = requireDb();
      return [...defaultWhatsAppTemplatesFor(database)];
    },

    async saveDefaultWhatsAppTemplate(key: WhatsAppTemplate['key'], body: string) {
      await sleep();
      await hydrate();
      assertFullAdmin();
      const database = requireDb();
      const templates = defaultWhatsAppTemplatesFor(database);
      const index = templates.findIndex((t) => t.key === key);
      if (index >= 0) {
        templates[index] = { ...templates[index], body };
        database.defaultWhatsAppTemplates = templates;
        await persistDb();
      }
    },

    async listAdminUsers() {
      await hydrate();
      assertFullAdmin();
      const database = requireDb();
      return [...(database.adminUsers ?? [])].sort((a, b) => {
        if (a.isPrimary) return -1;
        if (b.isPrimary) return 1;
        return a.createdAt.localeCompare(b.createdAt);
      });
    },

    async createAdminUser(input: NewAdminUser) {
      await sleep();
      await hydrate();
      assertFullAdmin();
      const database = requireDb();

      const fullName = input.fullName.trim();
      const email = input.email.trim().toLowerCase();
      if (!fullName) {
        throw new RepositoryError('unknown', 'Please enter a full name.');
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new RepositoryError('unknown', 'Please enter a valid email address.');
      }
      if (input.password.length < 6) {
        throw new RepositoryError('unknown', 'Password must be at least 6 characters.');
      }
      if (
        email === 'admin@dioks.app' ||
        database.credentials.some((c) => c.email.toLowerCase() === email) ||
        (database.adminUsers ?? []).some((u) => u.email.toLowerCase() === email)
      ) {
        throw new RepositoryError('email_taken', 'An account with this email already exists.');
      }

      const role: AdminRole = input.role === 'admin' ? 'admin' : 'support';
      const userId = uid('usr');
      database.credentials.push({
        userId,
        email,
        password: input.password,
        fullName,
        role,
      });

      database.adminUsers = database.adminUsers ?? [];
      const created: AdminUser = {
        id: uid('adm'),
        userId,
        fullName,
        email,
        role,
        active: true,
        whatsappNumber: input.whatsappNumber?.trim(),
        showOnSupport: input.showOnSupport ?? (role === 'support'),
        roleTitle: input.roleTitle?.trim() || (role === 'support' ? 'Support Specialist' : 'System Admin'),
        createdAt: nowISO(),
        updatedAt: nowISO(),
      };
      database.adminUsers.push(created);
      await persistDb();
      return created;
    },

    async updateAdminUser(adminUserId: string, patch: Partial<AdminUser>) {
      await sleep();
      await hydrate();
      assertFullAdmin();
      const database = requireDb();
      database.adminUsers = database.adminUsers ?? [];
      const index = database.adminUsers.findIndex((u) => u.id === adminUserId);
      if (index < 0) throw new RepositoryError('not_found');

      const target = database.adminUsers[index];
      const updated: AdminUser = {
        ...target,
        ...patch,
        updatedAt: nowISO(),
      };
      database.adminUsers[index] = updated;

      if (patch.email || patch.fullName || patch.role) {
        const cred = database.credentials.find((c) => c.userId === target.userId);
        if (cred) {
          if (patch.email) cred.email = patch.email.trim().toLowerCase();
          if (patch.fullName) cred.fullName = patch.fullName.trim();
          if (patch.role) cred.role = patch.role;
        }
      }

      await persistDb();
      return updated;
    },

    async updateAdminUserRole(adminUserId: string, role: AdminRole) {
      await sleep();
      await hydrate();
      assertFullAdmin();
      const database = requireDb();
      database.adminUsers = database.adminUsers ?? [];
      const index = database.adminUsers.findIndex((u) => u.id === adminUserId);
      if (index < 0) throw new RepositoryError('not_found');

      const target = database.adminUsers[index];
      if (target.isPrimary || target.userId === 'usr_admin') {
        throw new RepositoryError('read_only', 'The primary system admin role cannot be changed.');
      }
      if (session?.userId && target.userId === session.userId) {
        throw new RepositoryError('read_only', 'You cannot change your own active role.');
      }

      const nextRole: AdminRole = role === 'admin' ? 'admin' : 'support';
      const updated: AdminUser = {
        ...target,
        role: nextRole,
        updatedAt: nowISO(),
      };
      database.adminUsers[index] = updated;

      const cred = database.credentials.find((c) => c.userId === target.userId);
      if (cred) cred.role = nextRole;

      await persistDb();
      return updated;
    },

    async toggleAdminUserActive(adminUserId: string, active: boolean) {
      await sleep();
      await hydrate();
      assertFullAdmin();
      const database = requireDb();
      database.adminUsers = database.adminUsers ?? [];
      const index = database.adminUsers.findIndex((u) => u.id === adminUserId);
      if (index < 0) throw new RepositoryError('not_found');

      const target = database.adminUsers[index];
      if (target.isPrimary || target.userId === 'usr_admin') {
        throw new RepositoryError('read_only', 'The primary system admin account cannot be paused.');
      }
      if (session?.userId && target.userId === session.userId) {
        throw new RepositoryError('read_only', 'You cannot pause your own signed-in account.');
      }

      const updated: AdminUser = {
        ...target,
        active,
        updatedAt: nowISO(),
      };
      database.adminUsers[index] = updated;
      await persistDb();
      return updated;
    },

    async removeAdminUser(adminUserId: string) {
      await sleep();
      await hydrate();
      assertFullAdmin();
      const database = requireDb();
      database.adminUsers = database.adminUsers ?? [];
      const target = database.adminUsers.find((u) => u.id === adminUserId);
      if (!target) throw new RepositoryError('not_found');
      if (target.isPrimary || target.userId === 'usr_admin') {
        throw new RepositoryError('read_only', 'The primary system admin account cannot be removed.');
      }
      if (session?.userId && target.userId === session.userId) {
        throw new RepositoryError('read_only', 'You cannot remove your own signed-in account.');
      }

      database.adminUsers = database.adminUsers.filter((u) => u.id !== adminUserId);
      database.credentials = database.credentials.filter((c) => c.userId !== target.userId);
      await persistDb();
    },
  },
};

/** Dev helper — restores the demo dataset and signs out. */
export async function resetMockDatabase(): Promise<void> {
  db = createSeedDatabase();
  session = null;
  hydrated = true;
  await persistDb();
  await persistSession();
}

/** Dev helper — wipes persisted mock state so the next read re-seeds. */
export async function clearMockDatabase(): Promise<void> {
  db = null;
  session = null;
  hydrated = false;
  await storage.multiRemove([DB_KEY, SESSION_KEY]);
}




