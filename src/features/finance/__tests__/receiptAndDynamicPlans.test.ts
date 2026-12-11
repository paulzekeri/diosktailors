import { beforeEach, describe, expect, it } from 'vitest';

import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '@/data/mock/seed';
import { mockRepository, resetMockDatabase } from '@/data/mock/mockRepository';
import { buildPaymentReceipt, formatReceiptWhatsAppMessage } from '@/features/finance/receipt';
import {
  PLAN_FEATURES,
  featureAllowed,
  maxStaffSeatsForPlan,
  planSupportsStaff,
} from '@/features/plans/entitlements';

describe('payment receipts & admin-configurable plan features', () => {
  beforeEach(async () => {
    await resetMockDatabase();
  });

  it('formats advance/part payment and full balance settlement receipts for WhatsApp', () => {
    const project = {
      id: 'prj_test_1',
      name: 'Bespoke Agbada 3-Piece',
      quantity: 1,
      amountCharged: 120000,
      expectedDeliveryAt: '2026-12-24',
    };
    const business = {
      id: 'biz_1',
      userId: 'usr_1',
      businessName: 'Zainab Atelier',
      whatsappNumber: '+2348031112222',
      address: '14 Allen Avenue, Ikeja',
      socialMedia: {},
      preferredUnit: 'inches' as const,
      referralCode: 'ZAINAB1',
      timezone: 'Africa/Lagos',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    const customer = {
      id: 'cus_1',
      fullName: 'Chief Adewale Ogunleye',
      phoneE164: '+2348095551234',
      whatsappE164: '+2348095551234',
    };

    // 1. First advance deposit (₦50,000 of ₦120,000)
    const advanceReceipt = buildPaymentReceipt({
      business,
      customer,
      customerName: customer.fullName,
      project,
      paymentAmount: 50000,
      paymentDate: '2026-12-10',
      paymentNotes: 'GTBank Transfer',
      paymentIndex: 1,
      totalPaidAfterThis: 50000,
      receiptId: 'fin_001a',
    });

    expect(advanceReceipt.paymentTypeLabel).toBe('Advance / Deposit Payment');
    expect(advanceReceipt.isFullSettlement).toBe(false);
    expect(advanceReceipt.remainingBalance).toBe(70000);
    expect(advanceReceipt.customerWhatsapp).toBe('+2348095551234');

    const advanceMsg = formatReceiptWhatsAppMessage(advanceReceipt);
    expect(advanceMsg).toContain('*PAYMENT RECEIPT*');
    expect(advanceMsg).toContain('Zainab Atelier');
    expect(advanceMsg).toContain('Advance / Deposit Payment');
    expect(advanceMsg).toContain('50,000');
    expect(advanceMsg).toContain('70,000');
    expect(advanceMsg).toContain('GTBank Transfer');

    // 2. Final balance payment (₦70,000 -> total ₦120,000)
    const balanceReceipt = buildPaymentReceipt({
      business,
      customer,
      customerName: customer.fullName,
      project,
      paymentAmount: 70000,
      paymentDate: '2026-12-11',
      paymentIndex: 2,
      totalPaidAfterThis: 120000,
      receiptId: 'fin_002b',
    });

    expect(balanceReceipt.paymentTypeLabel).toBe('Final Balance Payment (Paid in Full)');
    expect(balanceReceipt.isFullSettlement).toBe(true);
    expect(balanceReceipt.remainingBalance).toBe(0);

    const balanceMsg = formatReceiptWhatsAppMessage(balanceReceipt);
    expect(balanceMsg).toContain('Final Balance Payment (Paid in Full)');
    expect(balanceMsg).toContain('PAID IN FULL');

    // 3. Single lump-sum full payment
    const fullReceipt = buildPaymentReceipt({
      business,
      customer,
      customerName: customer.fullName,
      project,
      paymentAmount: 120000,
      paymentDate: '2026-12-11',
      paymentIndex: 1,
      totalPaidAfterThis: 120000,
      receiptId: 'fin_003c',
    });
    expect(fullReceipt.paymentTypeLabel).toBe('Full Payment (Paid in Full)');
    expect(fullReceipt.isFullSettlement).toBe(true);
  });

  it('gates payment_receipts to Premium and Premium Pro by default, with owner/secretary staff access', () => {
    expect(featureAllowed('payment_receipts', 'basic')).toBe(false);
    expect(featureAllowed('payment_receipts', 'standard')).toBe(false);
    expect(featureAllowed('payment_receipts', 'premium', 'owner')).toBe(true);
    expect(featureAllowed('payment_receipts', 'premium', 'secretary')).toBe(true);
    expect(featureAllowed('payment_receipts', 'premium', 'supervisor')).toBe(false);
    expect(featureAllowed('payment_receipts', 'premium', 'tailor')).toBe(false);
    expect(featureAllowed('payment_receipts', 'premium_pro', 'owner')).toBe(true);
  });

  it('allows Admin to dynamically configure features on Basic, Standard, Premium, and Premium Pro', async () => {
    await mockRepository.auth.signIn({ email: 'admin@dioks.app', password: 'admin123' });

    const saved = await mockRepository.admin.saveConfig({
      planFeatures: {
        basic: [...PLAN_FEATURES.basic, 'payment_receipts'],
        standard: [...PLAN_FEATURES.standard, 'payment_receipts', 'staff_accounts'],
        premium: [...PLAN_FEATURES.premium],
        premium_pro: [...PLAN_FEATURES.premium_pro],
      },
    });

    const sysConfig = await mockRepository.system.getConfig();
    expect(sysConfig.planFeatures?.basic).toContain('payment_receipts');
    expect(featureAllowed('payment_receipts', 'basic', 'owner', sysConfig)).toBe(true);
    expect(featureAllowed('income_tracker', 'basic', 'owner', sysConfig)).toBe(false);

    expect(planSupportsStaff('standard', saved)).toBe(true);
    expect(maxStaffSeatsForPlan('standard', saved)).toBe(saved.maxStaffSeats);

    // Admin can also remove a feature dynamically from Standard
    await mockRepository.admin.saveConfig({
      planFeatures: {
        ...saved.planFeatures,
        standard: PLAN_FEATURES.standard.filter((f) => f !== 'debtors'),
      },
    });
    const updatedConfig = await mockRepository.system.getConfig();
    expect(featureAllowed('debtors', 'standard', 'owner', updatedConfig)).toBe(false);

    // Sign back in as demo tailor on Standard/Premium works cleanly
    await mockRepository.auth.signIn({ email: DEMO_ACCOUNTS[0].email, password: DEMO_PASSWORD });
    const sub = await mockRepository.subscription.get();
    expect(featureAllowed('payment_receipts', sub.planKey, 'owner', updatedConfig)).toBe(true);
  });
});
