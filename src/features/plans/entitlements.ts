import type { AdminConfig, FeatureKey, PlanKey, StaffRole, Subscription } from '@/data/types';

export type { FeatureKey, PlanKey };

export const PLAN_NAMES: Record<PlanKey, string> = {
  basic: 'Basic',
  standard: 'Standard',
  premium: 'Premium',
  premium_pro: 'Premium Pro',
};

export const PLAN_PRICES_NGN: Record<PlanKey, number> = {
  basic: 3000,
  standard: 5000,
  premium: 10000,
  premium_pro: 15000,
};

export const PLAN_TAGLINES: Record<PlanKey, string> = {
  basic: 'Core studio, job pricing & profit per job, Tailor Community',
  standard: 'Everything in Basic + Income Tracker, Debtors & PDF/CSV statements',
  premium: 'Everything in Standard + WhatsApp Payment Receipts, Staff (up to 3 users) & Job Assignment',
  premium_pro: 'Everything in Premium + Up to 9 Staff Users for growing workshops',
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
  'payment_receipts',
  'staff_accounts',
  'job_assignment',
  'catalog',
];

export const PLAN_FEATURES: Record<PlanKey, ReadonlyArray<FeatureKey>> = {
  basic: BASIC_FEATURES,
  standard: STANDARD_FEATURES,
  premium: PREMIUM_FEATURES,
  premium_pro: PREMIUM_FEATURES,
};

export const CONFIGURABLE_FEATURES: ReadonlyArray<{
  key: FeatureKey;
  label: string;
  description: string;
  defaultMinPlan: PlanKey;
}> = [
  {
    key: 'measurements',
    label: 'Measurements & Diagrams',
    description: 'Unlimited customers, measurement book & body diagrams',
    defaultMinPlan: 'basic',
  },
  {
    key: 'whatsapp_messages',
    label: 'Customer WhatsApp Templates',
    description: 'Order received, pickup ready & celebration greetings',
    defaultMinPlan: 'basic',
  },
  {
    key: 'reminders',
    label: 'Due Dates & Reminders',
    description: 'Start dates, delivery deadlines & follow-up alerts',
    defaultMinPlan: 'basic',
  },
  {
    key: 'measurement_share',
    label: 'Share Measurement Card',
    description: 'Send customer measurements cleanly on WhatsApp',
    defaultMinPlan: 'basic',
  },
  {
    key: 'categories',
    label: 'Garment Categories',
    description: 'Standard & custom studio garment templates',
    defaultMinPlan: 'basic',
  },
  {
    key: 'job_finance',
    label: 'Per-Job Pricing & Profit',
    description: 'Track job fee, advance deposits, costs & per-job profit',
    defaultMinPlan: 'basic',
  },
  {
    key: 'job_whatsapp_brief',
    label: 'Share Tailor Job Brief',
    description: 'Send sewing brief & measurements to external tailors',
    defaultMinPlan: 'basic',
  },
  {
    key: 'community',
    label: 'Tailor Community',
    description: 'Local tailor groups, cooperative alerts & discussions',
    defaultMinPlan: 'basic',
  },
  {
    key: 'income_tracker',
    label: 'Studio Income Tracker',
    description: 'Monthly income & expense cashbook across the whole studio',
    defaultMinPlan: 'standard',
  },
  {
    key: 'debtors',
    label: 'Studio Debtors List',
    description: 'All unpaid customer balances & 1-tap WhatsApp reminders',
    defaultMinPlan: 'standard',
  },
  {
    key: 'finance_reports',
    label: 'PDF & CSV Statements',
    description: 'Downloadable monthly income & expense financial reports',
    defaultMinPlan: 'standard',
  },
  {
    key: 'payment_receipts',
    label: 'Payment Receipts & WhatsApp Push',
    description: 'Generate advance/full payment receipts & forward to customer WhatsApp',
    defaultMinPlan: 'premium',
  },
  {
    key: 'staff_accounts',
    label: 'Multi-User Staff Accounts',
    description: 'Add Secretary, Supervisor & Tailor logins with role permissions',
    defaultMinPlan: 'premium',
  },
  {
    key: 'job_assignment',
    label: 'In-App Job Assignment',
    description: 'Assign jobs to staff & view "Assigned to me" tailor queue',
    defaultMinPlan: 'premium',
  },
  {
    key: 'catalog',
    label: 'Style Lookbook / Catalog',
    description: 'Studio design lookbook photos (when Style Catalog module is active)',
    defaultMinPlan: 'premium',
  },
];

/** Built later (V1.1 / V2 / V3) — shown as "coming soon", never faked. */
export const COMING_SOON: ReadonlyArray<FeatureKey> = ['bulk_entry'];

export const CURRENT_PLAN: PlanKey = 'standard';

export function resolvePlanKey(sub?: Pick<Subscription, 'planKey' | 'planName'> | null): PlanKey {
  if (!sub) return 'basic';
  if (
    sub.planKey === 'basic' ||
    sub.planKey === 'standard' ||
    sub.planKey === 'premium' ||
    sub.planKey === 'premium_pro'
  ) {
    return sub.planKey;
  }
  const lower = (sub.planName ?? '').toLowerCase();
  if (lower.includes('premium pro') || lower.includes('premium_pro')) return 'premium_pro';
  if (lower.includes('premium')) return 'premium';
  if (lower.includes('standard') || lower.includes('mvp')) return 'standard';
  if (lower.includes('basic')) return 'basic';
  return 'standard';
}

export function resolvePlanFeatures(
  plan: PlanKey,
  config?: Partial<AdminConfig> | null,
): ReadonlyArray<FeatureKey> {
  const override = config?.planFeatures?.[plan];
  if (Array.isArray(override)) {
    return override;
  }
  return PLAN_FEATURES[plan];
}

export function defaultPlanFeaturesMap(): Record<PlanKey, FeatureKey[]> {
  return {
    basic: [...PLAN_FEATURES.basic],
    standard: [...PLAN_FEATURES.standard],
    premium: [...PLAN_FEATURES.premium],
    premium_pro: [...PLAN_FEATURES.premium_pro],
  };
}

export function planSupportsStaff(plan: PlanKey, config?: Partial<AdminConfig> | null): boolean {
  if (config?.planFeatures?.[plan]) {
    return config.planFeatures[plan].includes('staff_accounts');
  }
  return plan === 'premium' || plan === 'premium_pro';
}

export function maxStaffSeatsForPlan(plan: PlanKey, config?: Partial<AdminConfig> | null): number {
  if (plan === 'premium_pro') return config?.premiumProMaxStaffSeats ?? 9;
  if (plan === 'premium') return config?.maxStaffSeats ?? 3;
  if (planSupportsStaff(plan, config)) return config?.maxStaffSeats ?? 3;
  return 0;
}

export function planPriceNgn(plan: PlanKey, config?: Partial<AdminConfig> | null): number {
  if (plan === 'basic') return config?.basicPriceNgn ?? config?.subscriptionPriceNgn ?? PLAN_PRICES_NGN.basic;
  if (plan === 'standard') return config?.standardPriceNgn ?? PLAN_PRICES_NGN.standard;
  if (plan === 'premium') return config?.premiumPriceNgn ?? PLAN_PRICES_NGN.premium;
  return config?.premiumProPriceNgn ?? PLAN_PRICES_NGN.premium_pro;
}

export const DEFAULT_REFERRAL_BONUSES: Record<PlanKey, number> = {
  basic: 500,
  standard: 1000,
  premium: 2000,
  premium_pro: 2500,
};

export function referralBonusForPlan(plan: PlanKey, config?: Partial<AdminConfig> | null): number {
  if (plan === 'basic') {
    return (
      config?.basicReferralBonusCoins ??
      config?.referralBonusCoins ??
      DEFAULT_REFERRAL_BONUSES.basic
    );
  }
  if (plan === 'standard') {
    return config?.standardReferralBonusCoins ?? DEFAULT_REFERRAL_BONUSES.standard;
  }
  if (plan === 'premium') {
    return config?.premiumReferralBonusCoins ?? DEFAULT_REFERRAL_BONUSES.premium;
  }
  return config?.premiumProReferralBonusCoins ?? DEFAULT_REFERRAL_BONUSES.premium_pro;
}

export function staffRoleCanAccessFeature(feature: FeatureKey, staffRole?: StaffRole): boolean {
  if (!staffRole || staffRole === 'owner') return true;
  if (staffRole === 'secretary') {
    return feature !== 'staff_accounts';
  }
  if (staffRole === 'supervisor') {
    // Operations Manager / Supervisor: manages customers, jobs, job assignment to tailors, measurements & deadlines.
    return !['income_tracker', 'debtors', 'finance_reports', 'staff_accounts', 'payment_receipts'].includes(feature);
  }
  // Tailor (sewing staff) role: focused on jobs, measurements, customers, reminders, community & WhatsApp briefs.
  if (staffRole === 'tailor') {
    return ![
      'income_tracker',
      'debtors',
      'finance_reports',
      'staff_accounts',
      'job_assignment',
      'payment_receipts',
    ].includes(feature);
  }
  return true;
}

export function staffRoleCanAccessSettingsArea(
  area: 'subscription' | 'staff' | 'danger' | 'business' | 'general',
  staffRole?: StaffRole,
): boolean {
  if (!staffRole || staffRole === 'owner') return true;
  if (area === 'subscription' || area === 'staff' || area === 'danger') return false;
  if ((staffRole === 'tailor' || staffRole === 'supervisor') && area === 'business') return false;
  return true;
}

export function featureAllowed(
  feature: FeatureKey,
  plan: PlanKey = CURRENT_PLAN,
  staffRole?: StaffRole,
  config?: Partial<AdminConfig> | null,
): boolean {
  return resolvePlanFeatures(plan, config).includes(feature) && staffRoleCanAccessFeature(feature, staffRole);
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
    summary: 'Customers, jobs, payments, receipts, expenses, Income Tracker & Debtors. Cannot change Billing or Staff.',
  },
  supervisor: {
    label: 'Operations Manager / Supervisor',
    badge: 'Supervisor',
    summary: 'Supervises workflow, assigns jobs to tailors, tracks due dates & measurements. No studio books or billing.',
  },
  tailor: {
    label: 'Tailor (Sewing & Measurements)',
    badge: 'Tailor',
    summary: 'Measurements, assigned jobs, due dates, reminders & community. No studio-wide financial totals or billing.',
  },
};
