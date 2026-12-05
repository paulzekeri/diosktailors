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

  it('is versioned so stored databases re-seed when the shape changes', () => {
    expect(MOCK_VERSION).toBe(3);
    expect(db.version).toBe(MOCK_VERSION);
  });

  it('has two studios and the three documented demo logins', () => {
    expect(db.businesses.map((business) => business.id)).toEqual([adaeze, bola]);
    expect(db.credentials).toHaveLength(3);
    expect(db.credentials.every((credential) => credential.password === DEMO_PASSWORD)).toBe(true);
    expect(db.credentials.map((credential) => credential.email).sort()).toEqual(
      DEMO_ACCOUNTS.map((account) => account.email).sort(),
    );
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

  it('seeds three templates with a default', () => {
    const templates = db.templates.filter((template) => template.businessId === adaeze);
    expect(templates.map((template) => template.id)).toEqual(['tpl_women', 'tpl_men', 'tpl_children']);
    expect(templates.find((template) => template.isDefault)?.id).toBe('tpl_women');
    expect(templates.map((template) => template.fields.length)).toEqual([18, 14, 10]);
  });

  it('seeds the fourteen standard categories as platform-owned rows', () => {
    expect(db.categories).toHaveLength(14);
    expect(db.categories.every((category) => category.businessId === null)).toBe(true);
    expect(db.categories.map((category) => category.id)).toContain('cat_unisex_custom');
    expect(db.categories.every((category) => category.fields.every((field) => field.order > 0))).toBe(
      true,
    );
  });

  it('seeds one measurement per customer + garment, with the legacy set migrated', () => {
    expect(db.categoryMeasurements.length).toBeGreaterThan(0);

    // The unique rule the P10 table will carry: one row per customer + garment.
    const pairs = db.categoryMeasurements.map((row) => `${row.customerId}:${row.categoryId}`);
    expect(new Set(pairs).size).toBe(pairs.length);
    expect(db.categoryMeasurements.every((row) => Boolean(row.businessId))).toBe(true);

    // R2.2 spec §5: the old versioned measurement is filed under Custom / Other…
    const migrated = db.categoryMeasurements.filter((row) => row.categoryId === 'cat_unisex_custom');
    expect(migrated.map((row) => row.customerId).sort()).toEqual(['cus_1', 'cus_2']);
    expect(Object.keys(migrated.find((row) => row.customerId === 'cus_1')?.data ?? {})).toHaveLength(18);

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

  it('keeps exactly one current measurement per customer with versions', () => {
    const versionsForAdaeze = db.measurements.filter((measurement) => measurement.customerId === 'cus_1');
    expect(versionsForAdaeze.map((measurement) => measurement.version)).toEqual([1, 2]);
    expect(versionsForAdaeze.filter((measurement) => measurement.isCurrent)).toHaveLength(1);
    expect(versionsForAdaeze.find((measurement) => measurement.isCurrent)?.version).toBe(2);

    const customersWithVersions = new Set(db.measurements.map((measurement) => measurement.customerId));
    for (const customerId of customersWithVersions) {
      const current = db.measurements.filter(
        (measurement) => measurement.customerId === customerId && measurement.isCurrent,
      );
      expect(current).toHaveLength(1);
    }
  });

  it('gives both studios a settings row and the six WhatsApp messages', () => {
    expect(db.settings).toHaveLength(2);
    expect(db.settings.every((row) => row.remindersEnabled && row.reminderTime === '08:00')).toBe(true);
    for (const businessId of [adaeze, bola]) {
      const templates = db.whatsappTemplates.filter((template) => template.businessId === businessId);
      expect(templates.map((template) => template.key).sort()).toEqual(
        [
          'anniversary',
          'birthday',
          'delivery_reminder',
          'measurement_reminder',
          'order_received',
          'ready_for_pickup',
        ].sort(),
      );
    }
    expect(db.referrals.filter((referral) => referral.referrerBusinessId === adaeze)).toHaveLength(2);
  });

  it('keeps one studio on a live trial and the other expired', () => {
    const trial = db.subscriptions.find((subscription) => subscription.businessId === adaeze);
    const expired = db.subscriptions.find((subscription) => subscription.businessId === bola);

    expect(trial?.status).toBe('trialing');
    expect(daysUntil(trial?.trialEndsAt ?? '')).toBeGreaterThan(0);
    expect(expired?.status).toBe('expired');
    expect(daysUntil(expired?.currentPeriodEnd ?? '')).toBeLessThan(0);
  });

  it('has no dangling references or duplicate ids', () => {
    const customerIds = new Set(db.customers.map((customer) => customer.id));
    expect(db.projects.every((project) => customerIds.has(project.customerId))).toBe(true);
    expect(db.measurements.every((measurement) => customerIds.has(measurement.customerId))).toBe(true);

    for (const collection of [
      db.businesses,
      db.customers,
      db.templates,
      db.categories,
      db.measurements,
      db.projects,
      db.whatsappTemplates,
      db.referrals,
    ]) {
      const ids = collection.map((row) => row.id);
      expect(new Set(ids).size).toBe(ids.length);
    }

    // Rows keyed by business rather than by id.
    for (const collection of [db.subscriptions, db.settings]) {
      const keys = collection.map((row) => row.businessId);
      expect(new Set(keys).size).toBe(keys.length);
    }

    const emails = db.credentials.map((credential) => credential.email.toLowerCase());
    expect(new Set(emails).size).toBe(emails.length);
  });
});
