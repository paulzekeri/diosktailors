/**
 * Calendar maths in a business's own timezone.
 *
 * Dates are stored as `YYYY-MM-DD`; "is this due today?" must be answered in the
 * studio's timezone rather than the device's default. Intl carries the IANA
 * database, so DST transitions are handled without a date library.
 */

function partsFor(timeZone: string, date: Date): Record<string, string> {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);

  return Object.fromEntries(parts.map((part) => [part.type, part.value]));
}

/** `YYYY-MM-DD` as seen in `timeZone` at `now`. Falls back to the device day. */
export function todayInZone(timeZone: string, now: Date = new Date()): string {
  try {
    const parts = partsFor(timeZone, now);
    return `${parts.year}-${parts.month}-${parts.day}`;
  } catch {
    const month = `${now.getMonth() + 1}`.padStart(2, '0');
    const day = `${now.getDate()}`.padStart(2, '0');
    return `${now.getFullYear()}-${month}-${day}`;
  }
}

/** Minutes `timeZone` is ahead of UTC at that instant (Lagos +60, London +0/+60). */
export function zoneOffsetMinutes(timeZone: string, date: Date): number {
  const parts = partsFor(timeZone, date);
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour) % 24,
    Number(parts.minute),
    Number(parts.second),
  );
  return Math.round((asUtc - date.getTime()) / 60_000);
}

/**
 * The instant a wall-clock date+time means in `timeZone`.
 * Resolved twice so a DST jump is applied to the corrected instant, not the guess.
 */
export function zonedDateTime(dateISO: string, timeHHMM: string, timeZone: string): Date {
  const [year, month, day] = dateISO.split('-').map(Number);
  const [hour, minute] = timeHHMM.split(':').map(Number);

  const wallClockAsUtc = Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1, hour ?? 0, minute ?? 0);
  try {
    const firstGuess = new Date(wallClockAsUtc - zoneOffsetMinutes(timeZone, new Date(wallClockAsUtc)) * 60_000);
    const corrected = new Date(wallClockAsUtc - zoneOffsetMinutes(timeZone, firstGuess) * 60_000);
    return corrected;
  } catch {
    return new Date(wallClockAsUtc);
  }
}
