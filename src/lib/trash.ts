/**
 * The 30-day recycle bin (PRD §10.1, plan §7.2 P7/P15).
 *
 * A soft-deleted customer keeps their measurements and projects; the row is only
 * purged when the retention window closes (P15 cron) or the tailor taps
 * "Delete now". One module owns the arithmetic so the trash screen, the danger
 * zone and the purge job cannot disagree about when "30 days" is over.
 */
import { addDaysISO, daysUntil, parseISODate } from './date';

export const TRASH_RETENTION_DAYS = 30;

/** The day this row is purged: deleted date + 30 days, as `YYYY-MM-DD`. */
export function trashExpiresOn(deletedAt: string): string {
  return addDaysISO(TRASH_RETENTION_DAYS, parseISODate(deletedAt));
}

/** Whole days left in the bin; 0 means it is purged today. Never negative. */
export function trashDaysLeft(deletedAt: string, now: Date = new Date()): number {
  return Math.max(0, daysUntil(trashExpiresOn(deletedAt), now));
}

export function trashExpiryLabel(deletedAt: string, now: Date = new Date()): string {
  const days = trashDaysLeft(deletedAt, now);
  if (days === 0) return 'Deletes today';
  if (days === 1) return 'Deletes tomorrow';
  return `${days} days left`;
}

/** A row inside the last week of its life gets the warning treatment. */
export function isExpiring(deletedAt: string, now: Date = new Date()): boolean {
  return trashDaysLeft(deletedAt, now) <= 7;
}

export interface TrashSummary {
  count: number;
  expiringSoon: number;
}

export function trashSummary(
  deleted: ReadonlyArray<{ deletedAt?: string }>,
  now: Date = new Date(),
): TrashSummary {
  const dates = deleted
    .map((customer) => customer.deletedAt)
    .filter((value): value is string => Boolean(value));

  return {
    count: dates.length,
    expiringSoon: dates.filter((deletedAt) => isExpiring(deletedAt, now)).length,
  };
}
