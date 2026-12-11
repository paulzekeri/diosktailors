import { beforeEach, describe, expect, it } from 'vitest';

import { mockRepository, resetMockDatabase } from '@/data/mock/mockRepository';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '@/data/mock/seed';
import { featureAllowed } from '@/features/plans/entitlements';
import { buildTailorBriefMessage } from '@/features/projects/tailorBrief';

describe('Marketers, Payouts, Referral Uniqueness, Tiers & Privacy Briefs', () => {
  beforeEach(async () => {
    await resetMockDatabase();
  });

  it('generates globally unique referral codes across marketers and tailor studios', async () => {
    const codes = new Set<string>();
    const existingTailors = await mockRepository.admin.listTailors();
    existingTailors.forEach((t) => codes.add(t.referralCode));
    const existingMarketers = await mockRepository.admin.listMarketers();
    existingMarketers.forEach((m) => codes.add(m.referralCode));
    const config = await mockRepository.system.getConfig();
    codes.add(config.defaultAdminReferralCode);

    for (let i = 0; i < 4; i += 1) {
      await mockRepository.auth.signUp({
        fullName: `Marketer ${i}`,
        email: `mkt_${i}@example.com`,
        password: 'Password123',
        role: 'marketer',
        phoneNumber: '+2348011112222',
        country: 'Ghana',
        state: 'Greater Accra',
        town: 'Osu',
        acceptedTerms: true,
      });
      const profile = await mockRepository.marketer.getProfile();
      expect(codes.has(profile.referralCode)).toBe(false);
      codes.add(profile.referralCode);
    }

    for (let j = 0; j < 3; j += 1) {
      await mockRepository.auth.signUp({
        fullName: `Studio Owner ${j}`,
        email: `studio_${j}@example.com`,
        password: 'Password123',
        role: 'tailor',
        country: 'Nigeria',
        state: 'Lagos',
        town: 'Yaba',
        acceptedTerms: true,
      });
      const biz = await mockRepository.business.create({
        businessName: `Studio ${j}`,
        whatsappNumber: '+2348039998888',
        socialMedia: {},
        preferredUnit: 'inches',
      });
      expect(codes.has(biz.referralCode)).toBe(false);
      codes.add(biz.referralCode);
    }
  }, 15_000);

  it('credits a public marketer 500 DOIK POINT when a referred tailor activates their subscription', async () => {
    await mockRepository.auth.signUp({
      fullName: 'Kofi Mensah',
      email: 'kofi@example.com',
      password: 'Password123',
      role: 'marketer',
      phoneNumber: '+233240001111',
      country: 'Ghana',
      state: 'Greater Accra',
      town: 'Accra',
      acceptedTerms: true,
    });
    const marketerProfile = await mockRepository.marketer.getProfile();
    expect(marketerProfile.doikPoints).toBe(0);
    const marketerCode = marketerProfile.referralCode;

    // A tailor registers using the marketer's code
    await mockRepository.auth.signUp({
      fullName: 'Efe Couture',
      email: 'efe@example.com',
      password: 'Password123',
      role: 'tailor',
      country: 'Nigeria',
      state: 'Lagos',
      town: 'Surulere',
      referralCode: marketerCode,
      acceptedTerms: true,
    });
    const efeStudio = await mockRepository.business.create({
      businessName: 'Efe Couture',
      whatsappNumber: '+2348091234567',
      socialMedia: {},
      preferredUnit: 'inches',
      country: 'Nigeria',
      state: 'Lagos',
      town: 'Surulere',
      referrerCode: marketerCode,
    });

    expect(efeStudio.town).toBe('Surulere');
    expect(efeStudio.state).toBe('Lagos');

    // Tailor pays for annual Basic plan
    await mockRepository.subscription.renew({ useDoikCoins: false, planKey: 'basic' });

    // Sign back in as marketer and inspect referrals & accrued points
    await mockRepository.auth.signIn({ email: 'kofi@example.com', password: 'Password123' });
    const updatedMarketer = await mockRepository.marketer.getProfile();
    expect(updatedMarketer.doikPoints).toBe(500);

    const referrals = await mockRepository.marketer.listReferrals();
    expect(referrals.length).toBe(1);
    expect(referrals[0]?.inviteeBusinessName).toBe('Efe Couture');
    expect(referrals[0]?.status).toBe('subscribed');
  });

  it('enforces minimum payout threshold, processes Paystack payouts, and refunds rejected requests', async () => {
    // Sign in as seeded marketer (starts with 2,500 DOIK POINT)
    await mockRepository.auth.signIn({
      email: DEMO_ACCOUNTS[1].email,
      password: DEMO_PASSWORD,
    });
    const initialProfile = await mockRepository.marketer.getProfile();
    expect(initialProfile.doikPoints).toBeGreaterThanOrEqual(2500);

    await expect(
      mockRepository.marketer.requestPayout({
        pointsRequested: 1000,
        bankName: 'GTBank',
        accountNumber: '0123456789',
        accountName: 'Chidi Okeke',
      }),
    ).rejects.toThrow(/Minimum payout is 2,000 DOIK POINT/i);

    const payout = await mockRepository.marketer.requestPayout({
      pointsRequested: 2000,
      bankName: 'GTBank',
      accountNumber: '0123456789',
      accountName: 'Chidi Okeke',
      cryptoWalletAddress: '0x1234abcd',
    });
    expect(payout.status).toBe('pending');
    expect(payout.amountNgn).toBe(2000);

    const afterRequest = await mockRepository.marketer.getProfile();
    expect(afterRequest.doikPoints).toBe(initialProfile.doikPoints - 2000);

    // Admin pays via Paystack
    await mockRepository.auth.signIn({ email: 'admin@dioks.app', password: 'admin123' });
    const paid = await mockRepository.admin.processPayout(payout.id, {
      status: 'paid',
      viaPaystack: true,
    });
    expect(paid.status).toBe('paid');
    expect(paid.paystackReference).toMatch(/^PSK-TRF-/);

    // Create another payout request and verify rejection refunds points
    await mockRepository.admin.updateMarketerPoints(initialProfile.id, 3000);
    await mockRepository.auth.signIn({
      email: DEMO_ACCOUNTS[1].email,
      password: DEMO_PASSWORD,
    });
    const secondPayout = await mockRepository.marketer.requestPayout({
      pointsRequested: 2200,
      bankName: 'Access Bank',
      accountNumber: '9876543210',
      accountName: 'Chidi Okeke',
    });
    await mockRepository.auth.signIn({ email: 'admin@dioks.app', password: 'admin123' });
    const rejected = await mockRepository.admin.processPayout(secondPayout.id, {
      status: 'rejected',
      note: 'Mismatch in account name',
    });
    expect(rejected.status).toBe('rejected');

    await mockRepository.auth.signIn({
      email: DEMO_ACCOUNTS[1].email,
      password: DEMO_PASSWORD,
    });
    const refundedProfile = await mockRepository.marketer.getProfile();
    expect(refundedProfile.doikPoints).toBe(3000);
  }, 15_000);

  it('enforces Basic, Standard, Premium, and staff role entitlements', async () => {
    // Basic allows Community and per-job Finance, but locks Income Tracker, Debtors, and Staff Accounts
    expect(featureAllowed('community', 'basic')).toBe(true);
    expect(featureAllowed('job_finance', 'basic')).toBe(true);
    expect(featureAllowed('job_whatsapp_brief', 'basic')).toBe(true);
    expect(featureAllowed('income_tracker', 'basic')).toBe(false);
    expect(featureAllowed('debtors', 'basic')).toBe(false);
    expect(featureAllowed('staff_accounts', 'basic')).toBe(false);

    // Standard unlocks Income Tracker & Debtors, keeps Staff Accounts on Premium
    expect(featureAllowed('income_tracker', 'standard')).toBe(true);
    expect(featureAllowed('debtors', 'standard')).toBe(true);
    expect(featureAllowed('finance_reports', 'standard')).toBe(true);
    expect(featureAllowed('staff_accounts', 'standard')).toBe(false);

    // Premium unlocks Staff Accounts & Job Assignment
    expect(featureAllowed('staff_accounts', 'premium', 'owner')).toBe(true);
    expect(featureAllowed('job_assignment', 'premium', 'owner')).toBe(true);

    // Staff roles: Secretary can see Income Tracker & Debtors, not Staff Accounts;
    // Operations Manager / Supervisor can assign jobs but cannot view studio books or Staff Accounts;
    // Tailor sees neither studio books, job assignment, nor billing.
    expect(featureAllowed('income_tracker', 'premium', 'secretary')).toBe(true);
    expect(featureAllowed('staff_accounts', 'premium', 'secretary')).toBe(false);
    expect(featureAllowed('job_assignment', 'premium', 'supervisor')).toBe(true);
    expect(featureAllowed('income_tracker', 'premium', 'supervisor')).toBe(false);
    expect(featureAllowed('debtors', 'premium', 'supervisor')).toBe(false);
    expect(featureAllowed('staff_accounts', 'premium', 'supervisor')).toBe(false);
    expect(featureAllowed('income_tracker', 'premium', 'tailor')).toBe(false);
    expect(featureAllowed('debtors', 'premium', 'tailor')).toBe(false);
    expect(featureAllowed('job_assignment', 'premium', 'tailor')).toBe(false);
    expect(featureAllowed('community', 'premium', 'tailor')).toBe(true);
    expect(featureAllowed('job_whatsapp_brief', 'premium', 'tailor')).toBe(true);

    // Premium studio enforces max 3 active staff seats (e.g. Secretary, Supervisor, Tailor)
    await mockRepository.auth.signIn({
      email: DEMO_ACCOUNTS[0].email,
      password: DEMO_PASSWORD,
    });
    const sub = await mockRepository.subscription.get();
    expect(sub.planKey).toBe('premium');

    const initialStaff = await mockRepository.staff.list();
    for (let s = initialStaff.length; s < 3; s += 1) {
      await mockRepository.staff.create({
        fullName: `Seat ${s + 1}`,
        email: `seat_${s + 1}@dioks.app`,
        password: 'Password123',
        role: 'supervisor',
      });
    }
    await expect(
      mockRepository.staff.create({
        fullName: 'Seat 4',
        email: 'seat_4@dioks.app',
        password: 'Password123',
        role: 'tailor',
      }),
    ).rejects.toThrow(/3 staff seats/i);

    // Upgrading to Premium Pro (₦15,000) unlocks up to 9 staff seats
    const proSub = await mockRepository.subscription.renew({ useDoikCoins: false, planKey: 'premium_pro' });
    expect(proSub.planKey).toBe('premium_pro');
    expect(proSub.planName).toBe('Premium Pro Annual');

    for (let s = 3; s < 9; s += 1) {
      await mockRepository.staff.create({
        fullName: `Seat ${s + 1}`,
        email: `seat_${s + 1}@dioks.app`,
        password: 'Password123',
        role: 'tailor',
      });
    }
    await expect(
      mockRepository.staff.create({
        fullName: 'Seat 10',
        email: 'seat_10@dioks.app',
        password: 'Password123',
        role: 'tailor',
      }),
    ).rejects.toThrow(/9 staff seats/i);
  }, 15_000);

  it('formats tailor WhatsApp job briefs without customer phone numbers or Naira prices', () => {
    const message = buildTailorBriefMessage({
      businessName: 'Adaeze Couture Studio',
      projectName: 'Greenfield School Uniform Shirts',
      quantity: 10,
      categoryName: 'Upper Body Measurements',
      unit: 'inches',
      fields: [
        { id: 'chest', label: 'Round Chest', group: 'upper', type: 'number', order: 1 },
        { id: 'sleeve', label: 'Short Sleeve Length', group: 'upper', type: 'number', order: 2 },
      ],
      measurementData: { chest: 38, sleeve: 9.5 },
      expectedDeliveryAt: '2026-12-20',
      description: '10 white poplin shirts with embroidered school crest',
      instructions: 'Double stitch all shoulder seams',
    });

    expect(message).toContain('Greenfield School Uniform Shirts (Qty: 10)');
    expect(message).toContain('Round Chest: 38 in');
    expect(message).toContain('Short Sleeve Length: 9.5 in');
    expect(message).toContain('Double stitch all shoulder seams');
    expect(message).not.toMatch(/\+234|₦|NGN/i);
  });

  it('signs in cleanly to Basic, Standard, Premium (with Secretary & Tailor), Marketer, and Admin demo accounts', async () => {
    const basicSession = await mockRepository.auth.signIn({ email: 'basic@dioks.app', password: DEMO_PASSWORD });
    expect(basicSession.hasProfile).toBe(true);
    expect((await mockRepository.subscription.get()).planKey).toBe('basic');

    const standardSession = await mockRepository.auth.signIn({ email: 'standard@dioks.app', password: DEMO_PASSWORD });
    expect(standardSession.hasProfile).toBe(true);
    expect((await mockRepository.subscription.get()).planKey).toBe('standard');

    const premiumSession = await mockRepository.auth.signIn({ email: 'adaeze@dioks.app', password: DEMO_PASSWORD });
    expect(premiumSession.hasProfile).toBe(true);
    expect((await mockRepository.subscription.get()).planKey).toBe('premium');
    const staff = await mockRepository.staff.list();
    expect(staff.map((m) => m.role).sort()).toEqual(['secretary', 'tailor']);

    const secSession = await mockRepository.auth.signIn({ email: 'secretary@dioks.app', password: DEMO_PASSWORD });
    expect(secSession.staffRole).toBe('secretary');

    const tailorSession = await mockRepository.auth.signIn({ email: 'tailor@dioks.app', password: DEMO_PASSWORD });
    expect(tailorSession.staffRole).toBe('tailor');

    const marketerSession = await mockRepository.auth.signIn({ email: 'marketer@dioks.app', password: DEMO_PASSWORD });
    expect(marketerSession.role).toBe('marketer');

    const adminSession = await mockRepository.auth.signIn({ email: 'admin@dioks.app', password: 'admin123' });
    expect(adminSession.isAdmin).toBe(true);
  }, 15_000);

  it('credits tiered DOIK POINT per plan (Basic 500, Standard 1000, Premium 2000, Premium Pro 2500) and honors admin overrides', async () => {
    // 1. Register a marketer who will refer 4 studios across all 4 plans
    await mockRepository.auth.signUp({
      fullName: 'Tunde Marketer',
      email: 'tunde.mkt@example.com',
      password: 'Password123',
      role: 'marketer',
      phoneNumber: '+2348010000001',
      country: 'Nigeria',
      state: 'Lagos',
      town: 'Ikeja',
      acceptedTerms: true,
    });
    const mkt = await mockRepository.marketer.getProfile();
    const code = mkt.referralCode;

    const plans = [
      { plan: 'basic' as const, expected: 500 },
      { plan: 'standard' as const, expected: 1000 },
      { plan: 'premium' as const, expected: 2000 },
      { plan: 'premium_pro' as const, expected: 2500 },
    ];

    let expectedTotal = 0;
    for (let i = 0; i < plans.length; i += 1) {
      const item = plans[i]!;
      await mockRepository.auth.signUp({
        fullName: `Tailor ${item.plan}`,
        email: `tier_ref_${i}@example.com`,
        password: 'Password123',
        role: 'tailor',
        referralCode: code,
        acceptedTerms: true,
      });
      await mockRepository.business.create({
        businessName: `Studio ${item.plan}`,
        whatsappNumber: '+2348031110000',
        socialMedia: {},
        preferredUnit: 'inches',
        referrerCode: code,
      });
      await mockRepository.subscription.renew({ useDoikCoins: false, planKey: item.plan });
      expectedTotal += item.expected;
    }

    await mockRepository.auth.signIn({ email: 'tunde.mkt@example.com', password: 'Password123' });
    const updatedMkt = await mockRepository.marketer.getProfile();
    expect(updatedMkt.doikPoints).toBe(expectedTotal); // 500 + 1000 + 2000 + 2500 = 6000

    const mktRefs = await mockRepository.marketer.listReferrals();
    expect(mktRefs.find((r) => r.inviteeBusinessName === 'Studio basic')?.pointsAwarded).toBe(500);
    expect(mktRefs.find((r) => r.inviteeBusinessName === 'Studio standard')?.pointsAwarded).toBe(1000);
    expect(mktRefs.find((r) => r.inviteeBusinessName === 'Studio premium')?.pointsAwarded).toBe(2000);
    expect(mktRefs.find((r) => r.inviteeBusinessName === 'Studio premium_pro')?.pointsAwarded).toBe(2500);

    // 2. Admin overrides Premium Pro referral bonus to 3,000 DOIK POINT and Tailor refers a friend
    await mockRepository.auth.signIn({ email: 'admin@dioks.app', password: 'admin123' });
    await mockRepository.admin.saveConfig({ premiumProReferralBonusCoins: 3000 });

    await mockRepository.auth.signIn({ email: DEMO_ACCOUNTS[0].email, password: DEMO_PASSWORD });
    const adaezeBefore = await mockRepository.business.get();
    const adaezeStartCoins = adaezeBefore.doikCoins ?? 0;

    await mockRepository.auth.signUp({
      fullName: 'Pro Invitee',
      email: 'pro_invitee@example.com',
      password: 'Password123',
      role: 'tailor',
      referralCode: adaezeBefore.referralCode,
      acceptedTerms: true,
    });
    await mockRepository.business.create({
      businessName: 'Pro Invitee Studio',
      whatsappNumber: '+2348090001111',
      socialMedia: {},
      preferredUnit: 'inches',
      referrerCode: adaezeBefore.referralCode,
    });
    await mockRepository.subscription.renew({ useDoikCoins: false, planKey: 'premium_pro' });

    await mockRepository.auth.signIn({ email: DEMO_ACCOUNTS[0].email, password: DEMO_PASSWORD });
    const adaezeAfter = await mockRepository.business.get();
    expect(adaezeAfter.doikCoins).toBe(adaezeStartCoins + 3000);
  }, 15_000);
});
