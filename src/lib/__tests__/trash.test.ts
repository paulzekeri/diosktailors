import { describe, expect, it } from 'vitest';

import { addDaysISO } from '../date';
import {
  TRASH_RETENTION_DAYS,
  isExpiring,
  trashDaysLeft,
  trashExpiryLabel,
  trashExpiresOn,
  trashSummary,
} from '../trash';

const NOW = new Date(2026, 10, 26, 10, 0, 0); // 26 Nov 2026

describe('trash retention', () => {
  it('keeps a row for 30 days from the day it was deleted', () => {
    expect(TRASH_RETENTION_DAYS).toBe(30);
    expect(trashExpiresOn('2026-11-26')).toBe('2026-12-26');
    expect(trashDaysLeft('2026-11-26', NOW)).toBe(30);
  });

  it('accepts a full timestamp, not just a date', () => {
    expect(trashExpiresOn('2026-11-26T09:00:00.000Z')).toBe('2026-12-26');
  });

  it('counts down as the window closes', () => {
    expect(trashDaysLeft(addDaysISO(-23, NOW), NOW)).toBe(7);
    expect(trashDaysLeft(addDaysISO(-29, NOW), NOW)).toBe(1);
    expect(trashDaysLeft(addDaysISO(-30, NOW), NOW)).toBe(0);
  });

  it('never reports a negative countdown for an overdue purge', () => {
    expect(trashDaysLeft(addDaysISO(-45, NOW), NOW)).toBe(0);
  });
});

describe('trash copy', () => {
  it('spells out the last two days instead of saying "0 days left"', () => {
    expect(trashExpiryLabel(addDaysISO(-30, NOW), NOW)).toBe('Deletes today');
    expect(trashExpiryLabel(addDaysISO(-29, NOW), NOW)).toBe('Deletes tomorrow');
    expect(trashExpiryLabel(addDaysISO(-23, NOW), NOW)).toBe('7 days left');
  });

  it('flags the final week', () => {
    expect(isExpiring(addDaysISO(-23, NOW), NOW)).toBe(true); // exactly 7 days left
    expect(isExpiring(addDaysISO(-29, NOW), NOW)).toBe(true); // last day
    expect(isExpiring(addDaysISO(-22, NOW), NOW)).toBe(false); // 8 days left
    expect(isExpiring(addDaysISO(-2, NOW), NOW)).toBe(false); // freshly deleted
  });
});

describe('trashSummary', () => {
  it('counts rows and those inside the final week, ignoring live customers', () => {
    const summary = trashSummary(
      [
        { deletedAt: addDaysISO(-23, NOW) },
        { deletedAt: addDaysISO(-29, NOW) },
        { deletedAt: addDaysISO(-2, NOW) },
        { deletedAt: addDaysISO(-20, NOW) },
        {},
      ],
      NOW,
    );
    expect(summary).toEqual({ count: 4, expiringSoon: 2 });
  });

  it('reports an empty bin as zeroes', () => {
    expect(trashSummary([], NOW)).toEqual({ count: 0, expiringSoon: 0 });
  });
});
