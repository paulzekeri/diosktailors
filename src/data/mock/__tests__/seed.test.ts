import { describe, expect, it } from 'vitest';

import { daysUntil } from '@/lib/date';

import { DEMO_ACCOUNTS, DEMO_PASSWORD, MOCK_VERSION, createSeedDatabase } from '../seed';

/**
 * The seed is the demo. P9 freezes it: these counts and ids must not drift before
 * sign-off, because the walkthrough script, the review pack and the screenshots
 * all describe this exact dataset. Change a number here deliberately, and update
 * docs/P9_DEMO_SCRIPT.md + the review pack in the same commit.
 */
describe('seeded demo dataset', () => {
  const db = createSeedDatabase();
  const adaeze = 'biz_adaeze';
  const bola = 'biz_expired';

  const standard = 'biz_standard';
  const basic = 'biz_basic';

  it('is versioned so stored databases re-seed when the shape changes', () => {
    expect(MOCK_VERSION).toBe(8);
    expect(db.version).toBe(MOCK_VERSION);
  });

  it('has four studios (Premium, Expired, Standard, Basic) and all documented demo logins', () => {
    expect(db.businesses.map((business) => business.id)).toEqual([adaeze, bola, standard, basic]);
    expect(db.credentials).toHaveLength(10);
    expect(db.credentials.every((credential) => credential.password === DEMO_PASSWORD)).toBe(true);
    const seededEmails = new Set(db.credentials.map((credential) => credential.email));
    for (const account of DEMO_ACCOUNTS) {
      expect(seededEmails.has(account.email)).toBe(true);
    }
    expect((db.adminUsers ?? []).map((u) => u.role).sort()).toEqual(['admin', 'support']);
  });

  it('gives Adaeze six live customers and two in the bin', () => {
    const ofAdaeze = db.customers.filter((customer) => customer.businessId === adaeze);
    expect(ofAdaeze).toHaveLength(8);
    expect(ofAdaeze.filter((customer) => !customer.deletedAt)).toHaveLength(6);
    expect(ofAdaeze.filter((customer) => customer.deletedAt).map((customer) => customer.id)).toEqual([
      'cus_9',
      'cus_10',
    ]);
    expect(db.customers.filter((customer) => customer.businessId === bola)).toHaveLength(2);
  });

  it('seeds the ten standard categories (3 male, 6 female, 1 unisex) as platform-owned rows', () => {
    expect(db.categories).toHaveLength(10);
    expect(db.categories.every((category) => category.businessId === null)).toBe(true);
    expect(db.categories.map((category) => category.id)).toContain('cat_unisex_custom');
    expect(db.categories.every((category) => category.fields.every((field) => field.order > 0))).toBe(
      true,
    );
  });

  it('seeds one measurement per customer + garment, with the old book filed as Custom', () => {
    expect(db.categoryMeasurements.length).toBeGreaterThan(0);
    expect(db.categoryMeasurements.every((row) => Boolean(row.businessId))).toBe(true);

    // R2.2 spec §5: the old measurement book's numbers are filed under Custom / Other…
    const filed = db.categoryMeasurements.find(
      (row) => row.customerId === 'cus_1' && row.categoryId === 'cat_unisex_custom',
    );
    expect(Object.keys(filed?.data ?? {})).toHaveLength(18);

    // …and the demo still shows real garments beside it.
    expect(db.categoryMeasurements.some((row) => row.categoryId === 'cat_women_gown')).toBe(true);
  });

  it('seeds the eight jobs the walkthrough describes', () => {
    const projects = db.projects.filter((project) => project.businessId === adaeze);
    expect(projects).toHaveLength(8);
    expect(projects.map((project) => project.status)).toEqual([
      'in_progress',
      'pending',
      'completed',
      'delivered',
      'archived',
      'pending',
      'in_progress',
      'completed',
    ]);
    expect(db.projects.filter((project) => project.businessId === bola)).toHaveLength(2);
  });

  it('keeps one measurement per garment and no versioned rows at all', () => {
    expect(db).not.toHaveProperty('measurements');
    expect(db).not.toHaveProperty('templates');

    // The unique rule the P10 table carries: one row per customer + garment.
    const pairs = db.categoryMeasurements.map((row) => `${row.customerId}:${row.categoryId}`);
    expect(new Set(pairs).size).toBe(pairs.length);
  });

  it('gives every studio a settings row and the seven WhatsApp messages', () => {
    expect(db.settings).toHaveLength(4);
    expect(db.settings.every((row) => row.remindersEnabled && row.reminderTime === '08:00')).toBe(true);
    for (const businessId of [adaeze, bola, standard, basic]) {
      const templates = db.whatsappTemplates.filter((template) => template.businessId === businessId);
      expect(templates.map((template) => template.key).sort()).toEqual(
        [
          'anniversary',
          'birthday',
          'delivery_reminder',
          'measurement_reminder',
          'measurement_share',
          'order_received',
          'ready_for_pickup',
        ].sort(),
      );
    }
    expect(db.referrals.filter((referral) => referral.referrerBusinessId === adaeze)).toHaveLength(2);
  });

  it('keeps Premium trial live, Basic and Standard active, and one studio expired, with two Premium staff', () => {
    const trial = db.subscriptions.find((subscription) => subscription.businessId === adaeze);
    const expired = db.subscriptions.find((subscription) => subscription.businessId === bola);
    const stdSub = db.subscriptions.find((subscription) => subscription.businessId === standard);
    const basicSub = db.subscriptions.find((subscription) => subscription.businessId === basic);

    expect(trial?.status).toBe('trialing');
    expect(trial?.planKey).toBe('premium');
    expect(daysUntil(trial?.trialEndsAt ?? '')).toBeGreaterThan(0);
    expect(expired?.status).toBe('expired');
    expect(daysUntil(expired?.currentPeriodEnd ?? '')).toBeLessThan(0);
    expect(stdSub?.status).toBe('active');
    expect(stdSub?.planKey).toBe('standard');
    expect(basicSub?.status).toBe('active');
    expect(basicSub?.planKey).toBe('basic');

    const adaezeStaff = (db.staffMembers ?? []).filter((m) => m.businessId === adaeze);
    expect(adaezeStaff.map((m) => m.role).sort()).toEqual(['secretary', 'tailor']);
  });

  it('has no dangling references or duplicate ids', () => {
    const customerIds = new Set(db.customers.map((customer) => customer.id));
    expect(db.projects.every((project) => customerIds.has(project.customerId))).toBe(true);
    expect(
      db.categoryMeasurements.every((measurement) => customerIds.has(measurement.customerId)),
    ).toBe(true);

    const categoryIds = new Set(db.categories.map((category) => category.id));
    expect(
      db.categoryMeasurements.every((measurement) => categoryIds.has(measurement.categoryId)),
    ).toBe(true);
    expect(
      db.projects
        .filter((project) => project.categoryId)
        .every((project) => categoryIds.has(project.categoryId as string)),
    ).toBe(true);

    for (const collection of [
      db.businesses,
      db.customers,
      db.categories,
      db.categoryMeasurements,
      db.projects,
      db.financeEntries,
      db.whatsappTemplates,
      db.referrals,
    ]) {
      const ids = collection.map((row) => row.id);
      expect(new Set(ids).size).toBe(ids.length);
    }

    // Seeded cashbook covers both income and expenses with valid project links.
    const adaezeFinance = db.financeEntries.filter((entry) => entry.businessId === adaeze);
    expect(adaezeFinance.some((entry) => entry.type === 'income' && entry.source === 'job_payment')).toBe(true);
    expect(adaezeFinance.some((entry) => entry.type === 'income' && entry.source === 'item_sale')).toBe(true);
    expect(adaezeFinance.some((entry) => entry.type === 'expense' && entry.source === 'materials')).toBe(true);
    expect(adaezeFinance.some((entry) => entry.type === 'expense' && entry.source === 'outside_work')).toBe(true);
    const projectIds = new Set(db.projects.map((project) => project.id));
    expect(
      db.financeEntries
        .filter((entry) => entry.projectId)
        .every((entry) => projectIds.has(entry.projectId as string)),
    ).toBe(true);

    // Rows keyed by business rather than by id.
    for (const collection of [db.subscriptions, db.settings]) {
      const keys = collection.map((row) => row.businessId);
      expect(new Set(keys).size).toBe(keys.length);
    }

    const emails = db.credentials.map((credential) => credential.email.toLowerCase());
    expect(new Set(emails).size).toBe(emails.length);
  });
});

