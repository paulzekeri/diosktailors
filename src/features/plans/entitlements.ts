/**
 * The plan gate (R2.3) — feature keys and which plan carries them.
 *
 * The client has not settled the Basic / Standard / Premium matrix yet (§5b item
 * 10 of the R2 plan), so **every plan carries everything** in the demo. The point of
 * shipping the model now is that menus and buttons already read from it: when the
 * matrix arrives it is a data change, not a screen change. Items that are not built
 * at all (`comingSoon`) say so plainly instead of pretending to be locked features.
 */
export type FeatureKey =
  | 'measurements'
  | 'whatsapp_messages'
  | 'reminders'
  | 'measurement_share'
  | 'categories'
  | 'income_tracker'
  | 'catalog'
  | 'community'
  | 'bulk_entry';

export type PlanKey = 'basic' | 'standard' | 'premium';

export const PLAN_NAMES: Record<PlanKey, string> = {
  basic: 'Basic',
  standard: 'Standard',
  premium: 'Premium',
};

/** Until the client answers: every plan gets every shipped feature. */
const EVERYTHING: ReadonlyArray<FeatureKey> = [
  'measurements',
  'whatsapp_messages',
  'reminders',
  'measurement_share',
  'categories',
  'income_tracker',
  'catalog',
  'community',
  'bulk_entry',
];

export const PLAN_FEATURES: Record<PlanKey, ReadonlyArray<FeatureKey>> = {
  basic: EVERYTHING,
  standard: EVERYTHING,
  premium: EVERYTHING,
};

/** Built later (V1.1 / V2 / V3) — shown as "coming soon", never faked. */
export const COMING_SOON: ReadonlyArray<FeatureKey> = [
  'income_tracker',
  'catalog',
  'community',
  'bulk_entry',
];

/** The mock business is on the MVP plan, which is `standard` for gating purposes. */
export const CURRENT_PLAN: PlanKey = 'standard';

export function featureAllowed(feature: FeatureKey, plan: PlanKey = CURRENT_PLAN): boolean {
  return PLAN_FEATURES[plan].includes(feature);
}
