import { beforeEach, describe, expect, it } from 'vitest';

import { mockRepository, resetMockDatabase } from '@/data/mock/mockRepository';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '@/data/mock/seed';

describe('Style Catalog Repository', () => {
  beforeEach(async () => {
    await resetMockDatabase();
  });

  it('lists seeded showcase styles for Adaeze featured-first', async () => {
    await mockRepository.auth.signIn({
      email: DEMO_ACCOUNTS[0].email,
      password: DEMO_PASSWORD,
    });

    const items = await mockRepository.catalog.list();
    expect(items.length).toBe(5);
    expect(items[0]?.featured).toBe(true);
    expect(items.some((i) => i.title.includes('Ankara'))).toBe(true);
  });

  it('creates, updates, and removes a studio catalog style', async () => {
    await mockRepository.auth.signIn({
      email: DEMO_ACCOUNTS[0].email,
      password: DEMO_PASSWORD,
    });

    const created = await mockRepository.catalog.create({
      title: 'Royal Velvet Agbada',
      categoryId: 'cat_men_upper_body',
      categoryName: 'Upper Body Measurements',
      gender: 'male',
      imageUrl: 'sample:senator_suit',
      basePriceNgn: 95000,
      turnaroundDays: 10,
      fabricNotes: '3-piece set with hand-embroidered neckline',
      featured: true,
    });

    expect(created.id).toBeTruthy();
    expect(created.basePriceNgn).toBe(95000);

    const updated = await mockRepository.catalog.update(created.id, {
      basePriceNgn: 105000,
      featured: false,
    });
    expect(updated.basePriceNgn).toBe(105000);
    expect(updated.featured).toBe(false);

    await mockRepository.catalog.remove(created.id);
    const listAfter = await mockRepository.catalog.list();
    expect(listAfter.some((i) => i.id === created.id)).toBe(false);
  });

  it('blocks creating styles when subscription is expired', async () => {
    const expiredAccount = DEMO_ACCOUNTS.find((account) => account.key === 'expired')!;
    await mockRepository.auth.signIn({
      email: expiredAccount.email,
      password: DEMO_PASSWORD,
    });

    const list = await mockRepository.catalog.list();
    expect(Array.isArray(list)).toBe(true);

    await expect(
      mockRepository.catalog.create({
        title: 'Blocked Style',
        gender: 'female',
        imageUrl: '',
      }),
    ).rejects.toThrow(/subscription_expired/);
  });
});
