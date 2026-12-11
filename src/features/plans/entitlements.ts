import type { AdminConfig, PlanKey, StaffRole, Subscription } from '@/data/types';

export type { PlanKey };

export type FeatureKey =
  | 'measurements'
  | 'whatsapp_messages'
  | 'reminders'
  | 'measurement_share'
  | 'categories'
  | 'job_finance'
  | 'job_whatsapp_brief'
  | 'community'
  | 'income_tracker'
  | 'debtors'
  | 'finance_reports'
  | 'staff_accounts'
  | 'job_assignment'
  | 'catalog'
  | 'bulk_entry';

export const PLAN_NAMES: Record<PlanKey, string> = {
  basic: 'Basic',
  standard: 'Standard',
  premium: 'Premium',
};

export const PLAN_PRICES_NGN: Record<PlanKey, number> = {
  basic: 3000,
  standard: 5000,
  premium: 10000,
};

export const PLAN_TAGLINES: Record<PlanKey, string> = {
  basic: 'Core studio, job pricing & profit per job, Tailor Community',
  standard: 'Everything in Basic + Income Tracker, Debtors & PDF/CSV statements',
  premium: 'Everything in Standard + Staff Accounts (up to 5) & Job Assignment',
};

const BASIC_FEATURES: ReadonlyArray<FeatureKey> = [
  'measurements',
  'whatsapp_messages',
  'reminders',
  'measurement_share',
  'categories',
  'job_finance',
  'job_whatsapp_brief',
  'community',
];

const STANDARD_FEATURES: ReadonlyArray<FeatureKey> = [
  ...BASIC_FEATURES,
  'income_tracker',
  'debtors',
  'finance_reports',
];

const PREMIUM_FEATURES: ReadonlyArray<FeatureKey> = [
  ...STANDARD_FEATURES,
  'staff_accounts',
  'job_assignment',
  'catalog',
];

export const PLAN_FEATURES: Record<PlanKey, ReadonlyArray<FeatureKey>> = {
  basic: BASIC_FEATURES,
  standard: STANDARD_FEATURES,
  premium: PREMIUM_FEATURES,
};

/** Built later (V1.1 / V2 / V3) — shown as "coming soon", never faked. */
export const COMING_SOON: ReadonlyArray<FeatureKey> = ['bulk_entry'];

export const CURRENT_PLAN: PlanKey = 'standard';

export function resolvePlanKey(sub?: Pick<Subscription, 'planKey' | 'planName'> | null): PlanKey {
  if (!sub) return 'basic';
  if (sub.planKey === 'basic' || sub.planKey === 'standard' || sub.planKey === 'premium') {
    return sub.planKey;
  }
  const lower = (sub.planName ?? '').toLowerCase();
  if (lower.includes('premium')) return 'premium';
  if (lower.includes('standard') || lower.includes('mvp')) return 'standard';
  if (lower.includes('basic')) return 'basic';
  return 'standard';
}

export function planPriceNgn(plan: PlanKey, config?: Partial<AdminConfig> | null): number {
  if (plan === 'basic') return config?.basicPriceNgn ?? config?.subscriptionPriceNgn ?? PLAN_PRICES_NGN.basic;
  if (plan === 'standard') return config?.standardPriceNgn ?? PLAN_PRICES_NGN.standard;
  return config?.premiumPriceNgn ?? PLAN_PRICES_NGN.premium;
}

export function staffRoleCanAccessFeature(feature: FeatureKey, staffRole?: StaffRole): boolean {
  if (!staffRole || staffRole === 'owner') return true;
  if (staffRole === 'secretary') {
    return feature !== 'staff_accounts';
  }
  // Tailor (sewing staff) role: focused on jobs, measurements, customers, reminders, community & WhatsApp briefs.
  if (staffRole === 'tailor') {
    return !['income_tracker', 'debtors', 'finance_reports', 'staff_accounts', 'job_assignment'].includes(feature);
  }
  return true;
}

export function staffRoleCanAccessSettingsArea(
  area: 'subscription' | 'staff' | 'danger' | 'business' | 'general',
  staffRole?: StaffRole,
): boolean {
  if (!staffRole || staffRole === 'owner') return true;
  if (area === 'subscription' || area === 'staff' || area === 'danger') return false;
  if (staffRole === 'tailor' && area === 'business') return false;
  return true;
}

export function featureAllowed(
  feature: FeatureKey,
  plan: PlanKey = CURRENT_PLAN,
  staffRole?: StaffRole,
): boolean {
  return PLAN_FEATURES[plan].includes(feature) && staffRoleCanAccessFeature(feature, staffRole);
}

export const STAFF_ROLE_META: Record<
  StaffRole,
  { label: string; badge: string; summary: string }
> = {
  owner: {
    label: 'Owner (Full Access)',
    badge: 'Owner',
    summary: 'Full studio access including Income Tracker, Debtors, Staff, Billing & Danger Zone.',
  },
  secretary: {
    label: 'Secretary (Front Desk & Books)',
    badge: 'Secretary',
    summary: 'Customers, jobs, payments, expenses, Income Tracker & Debtors. Cannot change Billing or Staff.',
  },
  tailor: {
    label: 'Tailor (Sewing & Measurements)',
    badge: 'Tailor',
    summary: 'Measurements, assigned jobs, due dates, reminders & community. No studio-wide financial totals or billing.',
  },
};
