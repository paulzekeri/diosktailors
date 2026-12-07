import { beforeEach, describe, expect, it } from 'vitest';

import { mockRepository } from '@/data/mock/mockRepository';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '@/data/mock/seed';
import { addDaysISO, todayISO } from '@/lib/date';

describe('scheduled projects filter', () => {
  beforeEach(async () => {
    await mockRepository.auth.signIn({
      email: DEMO_ACCOUNTS[0].email,
      password: DEMO_PASSWORD,
    });
  });

  it('lists only pending jobs with a proposedStartAt sorted earliest first', async () => {
    const start3Weeks = addDaysISO(21);
    const due5Weeks = addDaysISO(35);

    const created = await mockRepository.projects.create({
      customerId: 'cus_1',
      name: 'Bridal Reception Dress',
      orderReceivedAt: todayISO(),
      proposedStartAt: start3Weeks,
      expectedDeliveryAt: due5Weeks,
    });

    const scheduled = await mockRepository.projects.list('scheduled');
    expect(scheduled.every((p) => p.status === 'pending' && Boolean(p.proposedStartAt))).toBe(true);
    expect(scheduled.some((p) => p.id === created.id)).toBe(true);

    for (let i = 1; i < scheduled.length; i++) {
      expect((scheduled[i - 1].proposedStartAt ?? '') <= (scheduled[i].proposedStartAt ?? '')).toBe(true);
    }

    await mockRepository.projects.setStatus(created.id, 'in_progress');
    const afterStart = await mockRepository.projects.list('scheduled');
    expect(afterStart.some((p) => p.id === created.id)).toBe(false);
  });
});
