import { beforeEach, describe, expect, it } from 'vitest';

import { mockRepository, resetMockDatabase } from '@/data/mock/mockRepository';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '@/data/mock/seed';

describe('DOIK POINT Annual Subscription Renewal Rules', () => {
  beforeEach(async () => {
    await resetMockDatabase();
    await mockRepository.auth.signIn({
      email: DEMO_ACCOUNTS[0].email,
      password: DEMO_PASSWORD,
    });
  });

  it('cannot redeem Basic annual renewal with DOIK POINT if balance is below 3,000', async () => {
    await mockRepository.business.save({ doikCoins: 500 });
    const profile = await mockRepository.business.get();
    expect(profile.doikCoins).toBe(500);

    await expect(
      mockRepository.subscription.renew({ useDoikCoins: true, planKey: 'basic' }),
    ).rejects.toThrow(/3,000 DOIK POINT/i);

    const afterFailed = await mockRepository.business.get();
    expect(afterFailed.doikCoins).toBe(500);
  });

  it('renews Basic annual plan and deducts exactly 3,000 DOIK POINT when balance reaches or exceeds 3,000', async () => {
    await mockRepository.business.save({ doikCoins: 3500 });
    const profileBefore = await mockRepository.business.get();
    expect(profileBefore.doikCoins).toBe(3500);

    const renewed = await mockRepository.subscription.renew({
      useDoikCoins: true,
      planKey: 'basic',
    });
    expect(renewed.status).toBe('active');
    expect(renewed.planKey).toBe('basic');
    expect(renewed.planName).toBe('Basic Annual');

    // 3,000 points deducted: 3,500 - 3,000 = 500
    const profileAfter = await mockRepository.business.get();
    expect(profileAfter.doikCoins).toBe(500);
  });

  it('requires 5,000 DOIK POINT to redeem Standard annual plan', async () => {
    await mockRepository.business.save({ doikCoins: 3500 });
    await expect(
      mockRepository.subscription.renew({ useDoikCoins: true, planKey: 'standard' }),
    ).rejects.toThrow(/5,000 DOIK POINT/i);

    await mockRepository.business.save({ doikCoins: 5200 });
    const renewed = await mockRepository.subscription.renew({
      useDoikCoins: true,
      planKey: 'standard',
    });
    expect(renewed.status).toBe('active');
    expect(renewed.planKey).toBe('standard');
    expect(renewed.planName).toBe('Standard Annual');

    const profileAfter = await mockRepository.business.get();
    expect(profileAfter.doikCoins).toBe(200);
  });

  it('cash / Paystack renewal upgrades plan tier without deducting DOIK POINT', async () => {
    await mockRepository.business.save({ doikCoins: 1500 });

    const renewed = await mockRepository.subscription.renew({
      useDoikCoins: false,
      planKey: 'premium',
    });
    expect(renewed.status).toBe('active');
    expect(renewed.planKey).toBe('premium');
    expect(renewed.planName).toBe('Premium Annual');

    const profileAfter = await mockRepository.business.get();
    expect(profileAfter.doikCoins).toBe(1500);
  });
});
