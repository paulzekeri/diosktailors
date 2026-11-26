import { describe, expect, it } from 'vitest';

import {
  isSubscriptionActive,
  subscriptionDaysLeft,
  subscriptionKeyDate,
  subscriptionPhase,
  subscriptionReadOnly,
  subscriptionStatusLabel,
  subscriptionSummary,
} from '../subscription';

type Sub = Parameters<typeof subscriptionPhase>[0];

const NOW = new Date(2026, 10, 26, 10, 0, 0); // 26 Nov 2026, 10:00 local
const at = (days: number, hour = 9) => {
  const date = new Date(NOW);
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
};

const trialing = (trialEndsAt: string): Sub => ({ status: 'trialing', trialEndsAt });

describe('subscriptionPhase', () => {
  it('keeps a trial with time left in the trial', () => {
    expect(subscriptionPhase(trialing(at(9)), NOW)).toBe('trialing');
    expect(isSubscriptionActive(trialing(at(9)), NOW)).toBe(true);
  });

  it('expires a trial the moment its end passes, even when the stored status still says trialing', () => {
    expect(subscriptionPhase(trialing(at(0, 9)), NOW)).toBe('expired'); // ended at 09:00 today
    expect(subscriptionPhase(trialing(at(-1)), NOW)).toBe('expired');
    expect(isSubscriptionActive(trialing(at(-1)), NOW)).toBe(false);
    expect(subscriptionReadOnly(trialing(at(-1)), NOW)).toBe(true);
  });

  it('lets an active plan write until its paid period ends', () => {
    const active = { status: 'active' as const, trialEndsAt: at(-30), currentPeriodEnd: at(12) };
    expect(subscriptionPhase(active, NOW)).toBe('active');
    expect(subscriptionKeyDate(active, NOW)).toBe(active.currentPeriodEnd);
  });

  it('expires an active plan whose period ended', () => {
    const lapsed = { status: 'active' as const, trialEndsAt: at(-60), currentPeriodEnd: at(-2) };
    expect(subscriptionPhase(lapsed, NOW)).toBe('expired');
    expect(subscriptionKeyDate(lapsed, NOW)).toBeNull();
  });

  it('treats cancelled as cancelled and never writable', () => {
    const cancelled = { status: 'cancelled' as const, trialEndsAt: at(30), currentPeriodEnd: at(30) };
    expect(subscriptionPhase(cancelled, NOW)).toBe('cancelled');
    expect(isSubscriptionActive(cancelled, NOW)).toBe(false);
    expect(subscriptionKeyDate(cancelled, NOW)).toBeNull();
  });

  it('keeps an explicitly expired row expired whatever its dates say', () => {
    const expired = { status: 'expired' as const, trialEndsAt: at(30), currentPeriodEnd: at(30) };
    expect(subscriptionPhase(expired, NOW)).toBe('expired');
    expect(isSubscriptionActive(expired, NOW)).toBe(false);
  });

  it('falls back to the trial end when an active plan has no period end', () => {
    const active = { status: 'active' as const, trialEndsAt: at(5) };
    expect(subscriptionPhase(active, NOW)).toBe('active');
    expect(subscriptionDaysLeft(active, NOW)).toBe(5);
  });

  it('treats an unreadable date as expired rather than granting access', () => {
    expect(subscriptionPhase(trialing('not-a-date'), NOW)).toBe('expired');
    expect(isSubscriptionActive(trialing('not-a-date'), NOW)).toBe(false);
  });
});

describe('subscriptionDaysLeft', () => {
  it('counts whole calendar days to the trial end', () => {
    expect(subscriptionDaysLeft(trialing(at(9)), NOW)).toBe(9);
    expect(subscriptionDaysLeft(trialing(at(1)), NOW)).toBe(1);
  });

  it('counts a trial ending later today as zero days', () => {
    expect(subscriptionDaysLeft(trialing(at(0, 18)), NOW)).toBe(0);
  });

  it('never goes negative', () => {
    expect(subscriptionDaysLeft(trialing(at(-20)), NOW)).toBe(0);
  });
});

describe('labels and summaries', () => {
  it('names the phase', () => {
    expect(subscriptionStatusLabel(trialing(at(9)), NOW)).toBe('Free trial');
    expect(subscriptionStatusLabel(trialing(at(-1)), NOW)).toBe('Expired');
    expect(
      subscriptionStatusLabel({ status: 'active', trialEndsAt: at(-30), currentPeriodEnd: at(10) }, NOW),
    ).toBe('Active');
    expect(subscriptionStatusLabel({ status: 'cancelled', trialEndsAt: at(10) }, NOW)).toBe('Cancelled');
  });

  it('summarises a row for settings', () => {
    expect(subscriptionSummary(trialing(at(9)), NOW)).toBe('Free trial · 9 days left');
    expect(subscriptionSummary(trialing(at(1)), NOW)).toBe('Free trial · 1 day left');
    expect(subscriptionSummary(trialing(at(-1)), NOW)).toBe('Expired · read-only');
    expect(subscriptionSummary({ status: 'cancelled', trialEndsAt: at(-1) }, NOW)).toBe('Cancelled · read-only');
  });
});
