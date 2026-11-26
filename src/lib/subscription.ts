/**
 * Subscription state as a date question, not a status column.
 *
 * The mock repository gates writes with `isSubscriptionActive()`, the paywall and
 * the settings screens read `subscriptionPhase()` — one rule for both, so the UI
 * can never promise more than the data layer allows (PRD §10.4). P10's
 * `subscription_is_active()` SQL function performs the same comparison.
 */
import type { Subscription, SubscriptionStatus } from '@/data/types';

export type SubscriptionPhase = SubscriptionStatus;

const DAY_MS = 86_400_000;

function parsedTime(value: string | undefined): number | null {
  if (!value) return null;
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? null : parsed;
}

/** Whole calendar days between two local dates — a trial ending at 23:00 is still 0 days left. */
function calendarDaysBetween(from: Date, to: Date): number {
  const start = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const end = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((end - start) / DAY_MS);
}

/**
 * `status` is what was stored; the phase is what is true now. A trial whose end
 * date has passed is **expired** even though no background job has rewritten the
 * row yet — that single distinction is what keeps a lapsed account read-only.
 */
export function subscriptionPhase(
  sub: Pick<Subscription, 'status' | 'trialEndsAt' | 'currentPeriodEnd'>,
  now: Date = new Date(),
): SubscriptionPhase {
  if (sub.status === 'cancelled') return 'cancelled';
  if (sub.status === 'expired') return 'expired';

  if (sub.status === 'trialing') {
    const trialEnd = parsedTime(sub.trialEndsAt);
    return trialEnd !== null && trialEnd > now.getTime() ? 'trialing' : 'expired';
  }

  const periodEnd = parsedTime(sub.currentPeriodEnd);
  if (periodEnd !== null && periodEnd <= now.getTime()) return 'expired';
  return 'active';
}

/** Trialing and active may write; expired and cancelled may only read. */
export function isSubscriptionActive(
  sub: Pick<Subscription, 'status' | 'trialEndsAt' | 'currentPeriodEnd'>,
  now: Date = new Date(),
): boolean {
  const phase = subscriptionPhase(sub, now);
  return phase === 'trialing' || phase === 'active';
}

export function subscriptionReadOnly(
  sub: Pick<Subscription, 'status' | 'trialEndsAt' | 'currentPeriodEnd'>,
  now: Date = new Date(),
): boolean {
  return !isSubscriptionActive(sub, now);
}


/** Days until the date that matters (trial end, else renewal); 0 once it has passed. */
export function subscriptionDaysLeft(
  sub: Pick<Subscription, 'status' | 'trialEndsAt' | 'currentPeriodEnd'>,
  now: Date = new Date(),
): number {
  const target =
    subscriptionPhase(sub, now) === 'trialing' ? sub.trialEndsAt : (sub.currentPeriodEnd ?? sub.trialEndsAt);
  const end = parsedTime(target);
  if (end === null) return 0;
  return Math.max(0, calendarDaysBetween(now, new Date(end)));
}

export function subscriptionStatusLabel(
  sub: Pick<Subscription, 'status' | 'trialEndsAt' | 'currentPeriodEnd'>,
  now: Date = new Date(),
): string {
  switch (subscriptionPhase(sub, now)) {
    case 'trialing':
      return 'Free trial';
    case 'active':
      return 'Active';
    case 'expired':
      return 'Expired';
    case 'cancelled':
      return 'Cancelled';
  }
}

/** The date the next change happens; `null` when nothing is scheduled (expired / cancelled). */
export function subscriptionKeyDate(
  sub: Pick<Subscription, 'status' | 'trialEndsAt' | 'currentPeriodEnd'>,
  now: Date = new Date(),
): string | null {
  const phase = subscriptionPhase(sub, now);
  if (phase === 'trialing') return sub.trialEndsAt;
  if (phase === 'active') return sub.currentPeriodEnd ?? sub.trialEndsAt;
  return null;
}

/** One line for a settings row: `Free trial · 9 days left` · `Expired · read-only`. */
export function subscriptionSummary(
  sub: Pick<Subscription, 'status' | 'trialEndsAt' | 'currentPeriodEnd'>,
  now: Date = new Date(),
): string {
  const label = subscriptionStatusLabel(sub, now);
  if (subscriptionPhase(sub, now) !== 'trialing' && subscriptionPhase(sub, now) !== 'active') {
    return `${label} · read-only`;
  }
  const days = subscriptionDaysLeft(sub, now);
  const dayLabel = days === 1 ? '1 day left' : `${days} days left`;
  return `${label} · ${dayLabel}`;
}
