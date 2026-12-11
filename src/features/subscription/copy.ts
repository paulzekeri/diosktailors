import type { Subscription } from '@/data/types';
import { PLAN_NAMES, resolvePlanKey } from '@/features/plans/entitlements';
import { subscriptionSummary } from '@/lib/subscription';

/**
 * The paywall's words. One source so the read-only banner, the blocked-write
 * notice and the paywall screen never promise different things.
 */
export const READ_ONLY_COPY = {
  title: 'Your subscription has ended',
  banner: 'Your records are safe and readable. Renew to create, edit or delete anything.',
  action: 'Renew subscription',
  back: 'Back to my records',
} as const;

/** One line for the settings hub's subscription row. */
export function subscriptionRowValue(sub: Subscription): string {
  const tier = PLAN_NAMES[resolvePlanKey(sub)];
  return `${tier} · ${subscriptionSummary(sub)}`;
}
