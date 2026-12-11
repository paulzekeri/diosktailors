import { beforeEach, describe, expect, it } from 'vitest';

import { mockRepository, resetMockDatabase } from '@/data/mock/mockRepository';
import { DEMO_ACCOUNTS } from '@/data/mock/seed';
import type { Category, PromoSlide } from '@/data/types';

describe('Admin Portal Repository Operations', () => {
  beforeEach(async () => {
    await resetMockDatabase();
  });

  it('signs in the system developer admin account with isAdmin = true', async () => {
    const session = await mockRepository.auth.signIn({
      email: 'admin@dioks.app',
      password: 'admin123',
    });

    expect(session.userId).toBe('usr_admin');
    expect(session.isAdmin).toBe(true);
    expect(session.hasProfile).toBe(false);
  });

  it('lists tailors, updates DOIK POINT, changes plan tier, and toggles subscription status', async () => {
    const tailors = await mockRepository.admin.listTailors();
    expect(tailors.length).toBeGreaterThanOrEqual(2);

    const target = tailors[0]!;
    const updatedProfile = await mockRepository.admin.updateTailorCoins(target.id, 3200);
    expect(updatedProfile.doikCoins).toBe(3200);

    const activated = await mockRepository.admin.updateTailorSubscription(target.id, {
      status: 'active',
      addDays: 365,
      planKey: 'standard',
    });
    expect(activated.status).toBe('active');
    expect(activated.planKey).toBe('standard');
    expect(activated.planName).toBe('Standard Annual');
    expect(activated.currentPeriodEnd).toBeTruthy();

    const expired = await mockRepository.admin.updateTailorSubscription(target.id, {
      status: 'expired',
    });
    expect(expired.status).toBe('expired');
  });

  it('resets a tailor password manually so they can sign in with the new password', async () => {
    const tailors = await mockRepository.admin.listTailors();
    const adaeze = tailors.find((t) => t.email === DEMO_ACCOUNTS[0].email) ?? tailors[0]!;

    await mockRepository.admin.resetTailorPassword(adaeze.userId, 'NewTailorPass2026');

    const session = await mockRepository.auth.signIn({
      email: DEMO_ACCOUNTS[0].email,
      password: 'NewTailorPass2026',
    });
    expect(session.userId).toBe(adaeze.userId);
    expect(session.isAdmin).toBe(false);
  });

  it('exposes annual defaults and reflects config changes via repo.system.getConfig', async () => {
    const initialConfig = await mockRepository.system.getConfig();
    expect(initialConfig.basicPriceNgn).toBe(3000);
    expect(initialConfig.standardPriceNgn).toBe(5000);
    expect(initialConfig.premiumPriceNgn).toBe(10000);
    expect(initialConfig.premiumProPriceNgn).toBe(15000);
    expect(initialConfig.subscriptionDays).toBe(365);
    expect(initialConfig.trialDays).toBe(14);
    expect(initialConfig.referralBonusCoins).toBe(500);
    expect(initialConfig.basicReferralBonusCoins).toBe(500);
    expect(initialConfig.standardReferralBonusCoins).toBe(1000);
    expect(initialConfig.premiumReferralBonusCoins).toBe(2000);
    expect(initialConfig.premiumProReferralBonusCoins).toBe(2500);
    expect(initialConfig.coinRedemptionThreshold).toBe(3000);
    expect(initialConfig.minPayoutPoints).toBe(2000);
    expect(initialConfig.maxStaffSeats).toBe(3);
    expect(initialConfig.premiumProMaxStaffSeats).toBe(9);
    expect(initialConfig.styleCatalogEnabled).toBe(false);

    const saved = await mockRepository.admin.saveConfig({
      basicPriceNgn: 3500,
      standardPriceNgn: 6000,
      premiumPriceNgn: 12000,
      premiumProPriceNgn: 18000,
      subscriptionDays: 365,
      referralBonusCoins: 600,
      standardReferralBonusCoins: 1200,
      premiumReferralBonusCoins: 2200,
      premiumProReferralBonusCoins: 2800,
      coinRedemptionThreshold: 3500,
      defaultAdminReferralCode: 'DIOKS-BOSS',
      styleCatalogEnabled: true,
    });

    expect(saved.basicPriceNgn).toBe(3500);
    expect(saved.subscriptionPriceNgn).toBe(3500);
    expect(saved.standardPriceNgn).toBe(6000);
    expect(saved.premiumPriceNgn).toBe(12000);
    expect(saved.premiumProPriceNgn).toBe(18000);
    expect(saved.defaultAdminReferralCode).toBe('DIOKS-BOSS');
    expect(saved.styleCatalogEnabled).toBe(true);

    const publicConfig = await mockRepository.system.getConfig();
    expect(publicConfig.basicPriceNgn).toBe(3500);
    expect(publicConfig.premiumProPriceNgn).toBe(18000);
    expect(publicConfig.subscriptionDays).toBe(365);
    expect(publicConfig.referralBonusCoins).toBe(600);
    expect(publicConfig.basicReferralBonusCoins).toBe(600);
    expect(publicConfig.standardReferralBonusCoins).toBe(1200);
    expect(publicConfig.premiumReferralBonusCoins).toBe(2200);
    expect(publicConfig.premiumProReferralBonusCoins).toBe(2800);
    expect(publicConfig.coinRedemptionThreshold).toBe(3500);
    expect(publicConfig.styleCatalogEnabled).toBe(true);
  });

  it('creates, hides, and deletes graphic promo slider adverts', async () => {
    const customSlide: PromoSlide = {
      id: 'promo_custom_1',
      badge: 'HOLIDAY PROMO',
      title: 'Festive Season Discount',
      subtitle: 'Get 2 months bonus when referring 3 studios this month.',
      emoji: '🎉',
      gradient: 'linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%)',
      active: true,
      order: 99,
    };

    await mockRepository.admin.savePromo(customSlide);
    let activeList = await mockRepository.system.listPromos();
    expect(activeList.some((s) => s.id === customSlide.id)).toBe(true);

    // Hide the slide from tailor login popup while keeping it in admin list
    await mockRepository.admin.savePromo({ ...customSlide, active: false });
    activeList = await mockRepository.system.listPromos();
    expect(activeList.some((s) => s.id === customSlide.id)).toBe(false);

    const adminList = await mockRepository.admin.listPromos();
    expect(adminList.some((s) => s.id === customSlide.id)).toBe(true);

    await mockRepository.admin.deletePromo(customSlide.id);
    const afterDelete = await mockRepository.admin.listPromos();
    expect(afterDelete.some((s) => s.id === customSlide.id)).toBe(false);
  });

  it('creates and removes global standard garment categories and edits default WhatsApp templates', async () => {
    const cat: Category = {
      id: 'cat_global_agbada_test',
      businessId: null,
      name: 'Royal Agbada Set',
      gender: 'male',
      fields: [{ id: 'f_len', label: 'Agbada Length', group: 'length', type: 'number', order: 1 }],
      order: 20,
      createdAt: new Date().toISOString(),
    };

    const savedCat = await mockRepository.admin.saveGlobalCategory(cat);
    expect(savedCat.businessId).toBeNull();
    expect(savedCat.name).toBe('Royal Agbada Set');

    await mockRepository.admin.deleteGlobalCategory(cat.id);

    await mockRepository.admin.saveDefaultWhatsAppTemplate(
      'order_received',
      'Updated greeting for {{customer}} from {{business}}!',
    );
    const templates = await mockRepository.admin.listDefaultWhatsAppTemplates();
    const orderTpl = templates.find((t) => t.key === 'order_received');
    expect(orderTpl?.body).toBe('Updated greeting for {{customer}} from {{business}}!');
  });

  it('creates, promotes, pauses, and removes Admin & Support operators while blocking primary/self removal', async () => {
    await mockRepository.auth.signIn({ email: 'admin@dioks.app', password: 'admin123' });

    const initialTeam = await mockRepository.admin.listAdminUsers();
    expect(initialTeam.some((m) => m.email === 'admin@dioks.app' && m.role === 'admin')).toBe(true);
    expect(initialTeam.some((m) => m.email === 'support@dioks.app' && m.role === 'support')).toBe(true);

    // Create a new support operator
    const supportUser = await mockRepository.admin.createAdminUser({
      fullName: 'Tunde Helpdesk',
      email: 'tunde.support@dioks.app',
      password: 'SupportPass99',
      role: 'support',
    });
    expect(supportUser.role).toBe('support');
    expect(supportUser.active).toBe(true);

    // Promote to admin, then pause, then verify paused login fails
    const promoted = await mockRepository.admin.updateAdminUserRole(supportUser.id, 'admin');
    expect(promoted.role).toBe('admin');

    const paused = await mockRepository.admin.toggleAdminUserActive(supportUser.id, false);
    expect(paused.active).toBe(false);

    await expect(
      mockRepository.auth.signIn({ email: 'tunde.support@dioks.app', password: 'SupportPass99' }),
    ).rejects.toThrow(/paused/i);

    // Restore access and verify operator can sign in
    await mockRepository.admin.toggleAdminUserActive(supportUser.id, true);
    const tundeSession = await mockRepository.auth.signIn({
      email: 'tunde.support@dioks.app',
      password: 'SupportPass99',
    });
    expect(tundeSession.isAdmin).toBe(true);
    expect(tundeSession.adminRole).toBe('admin');

    // Switch back to primary admin and verify primary/self protections & deletion
    await mockRepository.auth.signIn({ email: 'admin@dioks.app', password: 'admin123' });
    const primary = initialTeam.find((m) => m.isPrimary)!;
    await expect(mockRepository.admin.removeAdminUser(primary.id)).rejects.toThrow(/primary/i);

    await mockRepository.admin.removeAdminUser(supportUser.id);
    const afterRemove = await mockRepository.admin.listAdminUsers();
    expect(afterRemove.some((m) => m.id === supportUser.id)).toBe(false);
  }, 15_000);

  it('restricts Support staff to tailor assistance & read-only payouts while blocking admin-only operations', async () => {
    const supportSession = await mockRepository.auth.signIn({
      email: 'support@dioks.app',
      password: 'demo1234',
    });
    expect(supportSession.isAdmin).toBe(true);
    expect(supportSession.adminRole).toBe('support');

    // Allowed: listing tailors, resetting tailor passwords, viewing marketers & payouts
    const tailors = await mockRepository.admin.listTailors();
    expect(tailors.length).toBeGreaterThanOrEqual(2);
    await mockRepository.admin.resetTailorPassword(tailors[0]!.userId, 'SupportReset123');
    const marketers = await mockRepository.admin.listMarketers();
    expect(marketers.length).toBeGreaterThanOrEqual(1);
    const payouts = await mockRepository.admin.listPayouts();
    expect(Array.isArray(payouts)).toBe(true);

    // Blocked: system pricing config, team creation, Paystack payout processing, DOIK POINT adjustments
    await expect(
      mockRepository.admin.saveConfig({ basicPriceNgn: 9999 }),
    ).rejects.toThrow(/Only a full System Admin/i);

    await expect(
      mockRepository.admin.createAdminUser({
        fullName: 'Rogue Admin',
        email: 'rogue@dioks.app',
        password: 'Password123',
        role: 'admin',
      }),
    ).rejects.toThrow(/Only a full System Admin/i);

    await expect(
      mockRepository.admin.updateTailorCoins(tailors[0]!.id, 99999),
    ).rejects.toThrow(/Only a full System Admin/i);

    if (payouts[0]) {
      await expect(
        mockRepository.admin.processPayout(payouts[0].id, { status: 'paid', viaPaystack: true }),
      ).rejects.toThrow(/Only a full System Admin/i);
    }
  }, 15_000);
});
