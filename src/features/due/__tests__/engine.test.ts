import { describe, expect, it } from 'vitest';

import type { Customer, Project } from '@/data';

import { buildDueItems, daysBetweenISO, groupDueItems, nextOccurrenceISO } from '../engine';

const BUSINESS = 'biz_1';
const STAMP = '2026-01-01T08:00:00.000Z';

function customer(overrides: Partial<Customer> & Pick<Customer, 'id' | 'fullName'>): Customer {
  return {
    businessId: BUSINESS,
    phoneE164: '+2348031234567',
    createdAt: STAMP,
    updatedAt: STAMP,
    ...overrides,
  };
}

function project(
  overrides: Partial<Project> & Pick<Project, 'id' | 'customerId' | 'name' | 'expectedDeliveryAt'>,
): Project {
  return {
    businessId: BUSINESS,
    status: 'in_progress',
    orderReceivedAt: '2026-11-01',
    attachments: [],
    createdAt: STAMP,
    updatedAt: STAMP,
    ...overrides,
  };
}

const TODAY = '2026-11-26';

describe('daysBetweenISO', () => {
  it('counts calendar days and tolerates timestamps', () => {
    expect(daysBetweenISO(TODAY, '2026-11-29')).toBe(3);
    expect(daysBetweenISO(TODAY, '2026-11-26T18:00:00.000Z')).toBe(0);
    expect(daysBetweenISO(TODAY, '2026-11-24')).toBe(-2);
  });

  it('crosses month and year boundaries', () => {
    expect(daysBetweenISO('2026-12-31', '2027-01-01')).toBe(1);
    expect(daysBetweenISO('2026-02-28', '2026-03-01')).toBe(1);
  });
});

describe('nextOccurrenceISO', () => {
  it('keeps a date later this year', () => {
    expect(nextOccurrenceISO('12-10', TODAY)).toBe('2026-12-10');
  });

  it('rolls a date that already passed to next year', () => {
    expect(nextOccurrenceISO('11-02', TODAY)).toBe('2027-11-02');
  });

  it('treats today as this year', () => {
    expect(nextOccurrenceISO('11-26', TODAY)).toBe('2026-11-26');
  });

  it('still accepts a legacy full ISO date', () => {
    expect(nextOccurrenceISO('1990-12-10', TODAY)).toBe('2026-12-10');
  });

  it('reminds a 29 February birthday on 28 February in a non-leap year', () => {
    expect(nextOccurrenceISO('02-29', '2026-02-25')).toBe('2026-02-28');
  });

  it('keeps 29 February in a leap year', () => {
    expect(nextOccurrenceISO('02-29', '2028-02-25')).toBe('2028-02-29');
  });
});

describe('buildDueItems — projects', () => {
  const ana = customer({ id: 'cus_1', fullName: 'Adaeze Okafor', whatsappE164: '+2348099999999' });
  const bola = customer({ id: 'cus_2', fullName: 'Bola Adeyemi' });

  const projects = [
    project({ id: 'p_2late', customerId: ana.id, name: 'Kaftan', expectedDeliveryAt: '2026-11-24' }),
    project({ id: 'p_today', customerId: bola.id, name: 'Agbada', expectedDeliveryAt: TODAY }),
    project({ id: 'p_3', customerId: ana.id, name: 'Gown', expectedDeliveryAt: '2026-11-29' }),
    project({ id: 'p_7', customerId: bola.id, name: 'Shirt', expectedDeliveryAt: '2026-12-03' }),
    project({ id: 'p_8', customerId: ana.id, name: 'Far away', expectedDeliveryAt: '2026-12-04' }),
  ];

  it('includes overdue and in-window deliveries, excludes beyond the window', () => {
    const items = buildDueItems({ projects, customers: [ana, bola], today: TODAY, windowDays: 7 });
    expect(items.map((item) => item.projectId)).toEqual(['p_2late', 'p_today', 'p_3', 'p_7']);
  });

  it('groups and signs the day counts', () => {
    const groups = groupDueItems(buildDueItems({ projects, customers: [ana, bola], today: TODAY }));
    expect(groups.overdue.map((item) => [item.projectId, item.daysUntil])).toEqual([['p_2late', -2]]);
    expect(groups.today.map((item) => item.daysUntil)).toEqual([0]);
    expect(groups.week.map((item) => item.daysUntil)).toEqual([3, 7]);
  });

  it('prefers WhatsApp over the phone number', () => {
    const items = buildDueItems({ projects: [projects[0]], customers: [ana], today: TODAY });
    expect(items[0].phoneE164).toBe('+2348099999999');
  });

  it('falls back to the phone number when there is no WhatsApp number', () => {
    const items = buildDueItems({ projects: [projects[1]], customers: [bola], today: TODAY });
    expect(items[0].phoneE164).toBe('+2348031234567');
  });

  it('turns a completed job into a follow-up (ready for pickup)', () => {
    const items = buildDueItems({
      projects: [
        project({
          id: 'p_done',
          customerId: ana.id,
          name: 'Suit',
          expectedDeliveryAt: '2026-11-25',
          status: 'completed',
        }),
      ],
      customers: [ana],
      today: TODAY,
    });
    expect(items).toHaveLength(1);
    expect(items[0].kind).toBe('follow_up');
    expect(items[0].daysUntil).toBe(-1);
  });

  it('ignores delivered, archived and orphaned projects, and deleted customers', () => {
    const items = buildDueItems({
      projects: [
        project({ id: 'p_delivered', customerId: ana.id, name: 'Delivered', expectedDeliveryAt: TODAY, status: 'delivered' }),
        project({ id: 'p_archived', customerId: ana.id, name: 'Archived', expectedDeliveryAt: TODAY, status: 'archived' }),
        project({ id: 'p_orphan', customerId: 'cus_missing', name: 'Orphan', expectedDeliveryAt: TODAY }),
        project({ id: 'p_deleted', customerId: 'cus_deleted', name: 'Deleted', expectedDeliveryAt: TODAY }),
      ],
      customers: [ana, customer({ id: 'cus_deleted', fullName: 'Gone', deletedAt: '2026-11-20' })],
      today: TODAY,
    });
    expect(items).toEqual([]);
  });

  it('emits a start reminder for pending jobs with proposedStartAt inside window and stops once started', () => {
    const scheduledPending = project({
      id: 'p_sched',
      customerId: ana.id,
      name: 'Scheduled Aso-ebi',
      status: 'pending',
      proposedStartAt: '2026-11-29',
      expectedDeliveryAt: '2026-12-20',
    });

    const beforeStart = buildDueItems({
      projects: [scheduledPending],
      customers: [ana],
      today: TODAY,
      windowDays: 7,
    });
    expect(beforeStart.map((item) => [item.kind, item.dueOn, item.daysUntil])).toEqual([
      ['start', '2026-11-29', 3],
    ]);

    const afterStart = buildDueItems({
      projects: [{ ...scheduledPending, status: 'in_progress' }],
      customers: [ana],
      today: TODAY,
      windowDays: 7,
    });
    expect(afterStart).toEqual([]);
  });
});

describe('buildDueItems — celebrations', () => {
  const ana = customer({
    id: 'cus_1',
    fullName: 'Adaeze Okafor',
    birthday: '11-26',
    anniversary: '11-29',
  });
  const bola = customer({ id: 'cus_2', fullName: 'Bola Adeyemi', birthday: '12-20' });

  it('includes today and this week, and rolls the rest to next year', () => {
    const items = buildDueItems({ projects: [], customers: [ana, bola], today: TODAY, windowDays: 7 });
    expect(items.map((item) => [item.kind, item.dueOn, item.daysUntil])).toEqual([
      ['birthday', '2026-11-26', 0],
      ['anniversary', '2026-11-29', 3],
    ]);
  });

  it('orders deliveries before celebrations on the same day', () => {
    const items = buildDueItems({
      projects: [project({ id: 'p_today', customerId: ana.id, name: 'Gown', expectedDeliveryAt: TODAY })],
      customers: [ana],
      today: TODAY,
      windowDays: 7,
    });
    expect(items.map((item) => item.kind)).toEqual(['delivery', 'birthday', 'anniversary']);
  });
});

describe('buildDueItems — the clock moves +30 days', () => {
  const ana = customer({ id: 'cus_1', fullName: 'Adaeze Okafor', birthday: '2026-11-26' });
  const projects = [
    project({ id: 'p_2late', customerId: ana.id, name: 'Kaftan', expectedDeliveryAt: '2026-11-24' }),
    project({ id: 'p_today', customerId: ana.id, name: 'Agbada', expectedDeliveryAt: '2026-11-26' }),
    project({
      id: 'p_3',
      customerId: ana.id,
      name: 'Gown',
      expectedDeliveryAt: '2026-11-29',
      status: 'completed',
    }),
  ];

  it('every job is overdue, the follow-up is still a follow-up, celebrations drop out', () => {
    const later = '2026-12-26';
    const items = buildDueItems({ projects, customers: [ana], today: later, windowDays: 7 });

    expect(items.every((item) => item.group === 'overdue')).toBe(true);
    expect(items.map((item) => [item.projectId, item.kind, item.daysUntil])).toEqual([
      ['p_2late', 'delivery', -32],
      ['p_today', 'delivery', -30],
      ['p_3', 'follow_up', -27],
    ]);
    expect(items.some((item) => item.kind === 'birthday')).toBe(false);
  });
});
