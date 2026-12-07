import { describe, expect, it } from 'vitest';

import { reminderCopy } from '../reminderCopy';
import { MAX_SCHEDULED_REMINDERS, selectRemindersToSchedule } from '../reminderSchedule';

describe('reminderCopy', () => {
  it('names the kind and the timing', () => {
    expect(reminderCopy({ kind: 'delivery', customerName: 'Adaeze Okafor', projectName: 'Gown', daysUntil: 0 })).toEqual({
      title: 'Delivery today',
      body: 'Adaeze Okafor · Gown',
    });
    expect(reminderCopy({ kind: 'delivery', customerName: 'Bola', projectName: 'Suit', daysUntil: 3 }).title).toBe(
      'Delivery in 3 days',
    );
    expect(reminderCopy({ kind: 'start', customerName: 'Bola', projectName: 'Aso-ebi', daysUntil: 1 })).toEqual({
      title: 'Start job tomorrow',
      body: 'Bola · Aso-ebi',
    });
    expect(reminderCopy({ kind: 'birthday', customerName: 'Bola', daysUntil: 1 }).title).toBe('Birthday tomorrow');
  });

  it('says how late an overdue job is', () => {
    expect(reminderCopy({ kind: 'delivery', customerName: 'Bola', projectName: 'Suit', daysUntil: -1 })).toEqual({
      title: 'Delivery overdue',
      body: 'Bola · Suit · 1 day late',
    });
    expect(reminderCopy({ kind: 'delivery', customerName: 'Bola', projectName: 'Suit', daysUntil: -9 }).body).toBe(
      'Bola · Suit · 9 days late',
    );
  });

  it('drops the job name for celebrations', () => {
    expect(reminderCopy({ kind: 'anniversary', customerName: 'Adaeze Okafor', daysUntil: 0 }).body).toBe(
      'Adaeze Okafor',
    );
  });
});

describe('selectRemindersToSchedule', () => {
  const items = [
    { id: 'late', dueOn: '2026-11-24', daysUntil: -2 },
    { id: 'today', dueOn: '2026-11-26', daysUntil: 0 },
    { id: 'in3', dueOn: '2026-11-29', daysUntil: 3 },
    { id: 'in7', dueOn: '2026-12-03', daysUntil: 7 },
  ];

  it('skips past reminders and fires future ones at the saved time in the studio timezone', () => {
    const scheduled = selectRemindersToSchedule(items, {
      reminderTime: '08:00',
      timeZone: 'Africa/Lagos',
      now: new Date('2026-11-26T06:00:00.000Z'), // 07:00 Lagos
    });

    expect(scheduled.map((entry) => entry.item.id)).toEqual(['today', 'in3', 'in7']);
    expect(scheduled[0].fireAt.toISOString()).toBe('2026-11-26T07:00:00.000Z');
  });

  it('drops a reminder whose time has already gone by today', () => {
    const scheduled = selectRemindersToSchedule(items, {
      reminderTime: '08:00',
      timeZone: 'Africa/Lagos',
      now: new Date('2026-11-26T09:00:00.000Z'), // 10:00 Lagos — today's 08:00 has passed
    });
    expect(scheduled.map((entry) => entry.item.id)).toEqual(['in3', 'in7']);
  });

  it('keeps only the nearest reminders when over the budget', () => {
    const many = Array.from({ length: 25 }, (_, index) => ({
      id: `item-${index}`,
      dueOn: `2026-12-${String(index + 1).padStart(2, '0')}`,
      daysUntil: index + 1,
    }));

    const scheduled = selectRemindersToSchedule(many, {
      reminderTime: '08:00',
      timeZone: 'Africa/Lagos',
      now: new Date('2026-11-26T06:00:00.000Z'),
    });

    expect(MAX_SCHEDULED_REMINDERS).toBe(20);
    expect(scheduled).toHaveLength(20);
    expect(scheduled[0].item.id).toBe('item-0');
    expect(scheduled[19].item.id).toBe('item-19');
  });

  it('returns nothing when every reminder is in the past', () => {
    expect(
      selectRemindersToSchedule([{ id: 'late', dueOn: '2026-11-24', daysUntil: -2 }], {
        reminderTime: '08:00',
        timeZone: 'Africa/Lagos',
      }),
    ).toEqual([]);
  });
});
