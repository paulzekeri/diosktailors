import type { Customer, Project } from '@/data';

/**
 * The due engine — one pure pass over projects and customers that answers
 * "what needs me today?" in the studio's own timezone.
 *
 * Deliveries and follow-ups are project dates; celebrations are the next
 * occurrence of a customer's birthday or anniversary. Everything is ISO-date
 * maths (no `Date` objects), so a DST jump can never change how many days are
 * between two calendar dates.
 */

export type DueKind = 'start' | 'delivery' | 'follow_up' | 'birthday' | 'anniversary';
export type DueGroup = 'overdue' | 'today' | 'week';

export interface DueItem {
  id: string;
  kind: DueKind;
  customerId: string;
  customerName: string;
  projectId?: string;
  projectName?: string;
  /** Business-local `YYYY-MM-DD`. */
  dueOn: string;
  /** Negative = overdue, 0 = today. */
  daysUntil: number;
  group: DueGroup;
  /** WhatsApp if known, otherwise the phone number. */
  phoneE164: string;
}

export interface DueInput {
  projects: Project[];
  customers: Customer[];
  /** Business-local `YYYY-MM-DD` (see `todayInZone`). */
  today: string;
  /** Days ahead to include; overdue items are always included. */
  windowDays?: number;
}

const GROUP_ORDER: Record<DueGroup, number> = { overdue: 0, today: 1, week: 2 };
const KIND_ORDER: Record<DueKind, number> = {
  delivery: 0,
  follow_up: 1,
  start: 2,
  birthday: 3,
  anniversary: 4,
};
const OPEN_PROJECT_STATUSES: ReadonlyArray<Project['status']> = ['pending', 'in_progress', 'completed'];

/** Whole calendar days between two ISO dates (UTC maths, DST-proof). */
export function daysBetweenISO(fromISO: string, toISO: string): number {
  const [fromYear, fromMonth, fromDay] = fromISO.slice(0, 10).split('-').map(Number);
  const [toYear, toMonth, toDay] = toISO.slice(0, 10).split('-').map(Number);
  const from = Date.UTC(fromYear ?? 1970, (fromMonth ?? 1) - 1, fromDay ?? 1);
  const to = Date.UTC(toYear ?? 1970, (toMonth ?? 1) - 1, toDay ?? 1);
  return Math.round((to - from) / 86_400_000);
}

/** `YYYY-MM-DD`, letting Date normalise impossible dates. */
function isoDate(year: number, month: number, day: number): string {
  const date = new Date(Date.UTC(year, month - 1, day));
  const paddedMonth = String(date.getUTCMonth() + 1).padStart(2, '0');
  const paddedDay = String(date.getUTCDate()).padStart(2, '0');
  return `${date.getUTCFullYear()}-${paddedMonth}-${paddedDay}`;
}

/**
 * The next time this month/day comes round (today counts as this year).
 * Takes `MM-DD` — what the app stores since R2.1 — and still tolerates a legacy
 * `YYYY-MM-DD`. A 29 February birthday is reminded on 28 February in a non-leap year.
 */
export function nextOccurrenceISO(monthDay: string, todayISO: string): string {
  const parts = monthDay.slice(0, 10).split('-').map(Number);
  const month = (parts.length >= 3 ? parts[1] : parts[0]) ?? 1;
  const day = (parts.length >= 3 ? parts[2] : parts[1]) ?? 1;

  /** Clamp to the real length of that month: 29 Feb → 28 Feb in a common year. */
  const clamp = (year: number) => {
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return isoDate(year, month, Math.min(day, lastDay));
  };

  const today = todayISO.slice(0, 10);
  const year = Number(today.slice(0, 4));
  const thisYear = clamp(year);
  return thisYear >= today ? thisYear : clamp(year + 1);
}

function groupFor(days: number): DueGroup {
  if (days < 0) return 'overdue';
  if (days === 0) return 'today';
  return 'week';
}

export function buildDueItems({ projects, customers, today, windowDays = 7 }: DueInput): DueItem[] {
  const todayISO = today.slice(0, 10);
  const customersById = new Map(
    customers.filter((customer) => !customer.deletedAt).map((customer) => [customer.id, customer]),
  );

  const items: DueItem[] = [];

  for (const project of projects) {
    if (!OPEN_PROJECT_STATUSES.includes(project.status)) continue;

    const customer = customersById.get(project.customerId);
    if (!customer) continue;

    if (project.status === 'pending' && project.proposedStartAt) {
      const startOn = project.proposedStartAt.slice(0, 10);
      const startDays = daysBetweenISO(todayISO, startOn);
      if (startDays <= windowDays) {
        items.push({
          id: `start_${project.id}`,
          kind: 'start',
          customerId: customer.id,
          customerName: customer.fullName,
          projectId: project.id,
          projectName: project.name,
          dueOn: startOn,
          daysUntil: startDays,
          group: groupFor(startDays),
          phoneE164: customer.whatsappE164 ?? customer.phoneE164,
        });
      }
    }

    const days = daysBetweenISO(todayISO, project.expectedDeliveryAt);
    if (days > windowDays) continue;

    const kind: DueKind = project.status === 'completed' ? 'follow_up' : 'delivery';
    items.push({
      id: `${kind}_${project.id}`,
      kind,
      customerId: customer.id,
      customerName: customer.fullName,
      projectId: project.id,
      projectName: project.name,
      dueOn: project.expectedDeliveryAt.slice(0, 10),
      daysUntil: days,
      group: groupFor(days),
      phoneE164: customer.whatsappE164 ?? customer.phoneE164,
    });
  }

  for (const customer of customersById.values()) {
    const celebrations: ReadonlyArray<[DueKind, string | undefined]> = [
      ['birthday', customer.birthday],
      ['anniversary', customer.anniversary],
    ];

    for (const [kind, stored] of celebrations) {
      if (!stored) continue;

      const dueOn = nextOccurrenceISO(stored, todayISO);
      const days = daysBetweenISO(todayISO, dueOn);
      if (days > windowDays) continue;

      items.push({
        id: `${kind}_${customer.id}`,
        kind,
        customerId: customer.id,
        customerName: customer.fullName,
        dueOn,
        daysUntil: days,
        group: groupFor(days),
        phoneE164: customer.whatsappE164 ?? customer.phoneE164,
      });
    }
  }

  return items.sort(
    (a, b) =>
      GROUP_ORDER[a.group] - GROUP_ORDER[b.group] ||
      a.daysUntil - b.daysUntil ||
      KIND_ORDER[a.kind] - KIND_ORDER[b.kind] ||
      a.customerName.localeCompare(b.customerName),
  );
}

export function groupDueItems(items: DueItem[]): Record<DueGroup, DueItem[]> {
  return {
    overdue: items.filter((item) => item.group === 'overdue'),
    today: items.filter((item) => item.group === 'today'),
    week: items.filter((item) => item.group === 'week'),
  };
}
