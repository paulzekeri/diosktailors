import { describe, expect, it } from 'vitest';

import { todayInZone, zoneOffsetMinutes, zonedDateTime } from '../timeZone';

describe('todayInZone', () => {
  it('uses the business timezone, not the machine timezone', () => {
    // 23:30 UTC is already the next day in Lagos (UTC+1).
    const lateUtc = new Date('2026-11-26T23:30:00.000Z');
    expect(todayInZone('Africa/Lagos', lateUtc)).toBe('2026-11-27');
    expect(todayInZone('UTC', lateUtc)).toBe('2026-11-26');
  });

  it('follows the London DST change', () => {
    // DST starts 29 March 2026 at 01:00 UTC: before that London is UTC+0.
    expect(todayInZone('Europe/London', new Date('2026-03-29T00:30:00.000Z'))).toBe('2026-03-29');
    // After 01:00 UTC London is UTC+1, so 23:30 UTC is already the 30th locally.
    expect(todayInZone('Europe/London', new Date('2026-03-29T23:30:00.000Z'))).toBe('2026-03-30');
  });

  it('falls back to the device day when the zone is unknown', () => {
    const now = new Date('2026-11-26T10:00:00.000Z');
    expect(todayInZone('Not/AZone', now)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('zoneOffsetMinutes', () => {
  it('reports Lagos as UTC+1 all year', () => {
    expect(zoneOffsetMinutes('Africa/Lagos', new Date('2026-01-15T12:00:00Z'))).toBe(60);
    expect(zoneOffsetMinutes('Africa/Lagos', new Date('2026-07-15T12:00:00Z'))).toBe(60);
  });

  it('reports London as +0 in winter and +60 in summer', () => {
    expect(zoneOffsetMinutes('Europe/London', new Date('2026-01-15T12:00:00Z'))).toBe(0);
    expect(zoneOffsetMinutes('Europe/London', new Date('2026-07-15T12:00:00Z'))).toBe(60);
  });
});

describe('zonedDateTime', () => {
  it('turns a Lagos wall-clock time into the right instant', () => {
    expect(zonedDateTime('2026-11-27', '08:00', 'Africa/Lagos').toISOString()).toBe(
      '2026-11-27T07:00:00.000Z',
    );
  });

  it('applies the London offset on both sides of the DST change', () => {
    expect(zonedDateTime('2026-03-28', '08:00', 'Europe/London').toISOString()).toBe(
      '2026-03-28T08:00:00.000Z',
    );
    expect(zonedDateTime('2026-03-30', '08:00', 'Europe/London').toISOString()).toBe(
      '2026-03-30T07:00:00.000Z',
    );
  });

  it('handles a negative offset (New York)', () => {
    expect(zonedDateTime('2026-07-15', '08:00', 'America/New_York').toISOString()).toBe(
      '2026-07-15T12:00:00.000Z',
    );
  });
});
