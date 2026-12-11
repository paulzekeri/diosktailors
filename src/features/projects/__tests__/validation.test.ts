import { describe, expect, it } from 'vitest';

import { EMPTY_PROJECT_FORM, toNewProject, toProjectFormValues, validateProjectForm } from '../validation';

const base = {
  ...EMPTY_PROJECT_FORM,
  name: 'Wedding gown',
  orderReceivedAt: '2026-11-20',
  expectedDeliveryAt: '2026-12-01',
};

function errorsOf(values: typeof base) {
  const result = validateProjectForm(values);
  if (result.success) throw new Error('expected the form to be invalid');
  return result.errors;
}

describe('validateProjectForm', () => {
  it('accepts a name, a received date and a due date', () => {
    const result = validateProjectForm(base);
    expect(result.success).toBe(true);
  });

  it('requires a name', () => {
    expect(errorsOf({ ...base, name: ' ' }).name).toBe('Give the job a name');
  });

  it('requires the date the job was received', () => {
    expect(errorsOf({ ...base, orderReceivedAt: '' }).orderReceivedAt).toBe(
      'Choose the date you received the job',
    );
  });

  it('rejects a received date in the future', () => {
    const future = new Date(Date.now() + 400 * 86_400_000).toISOString().slice(0, 10);
    expect(errorsOf({ ...base, orderReceivedAt: future }).orderReceivedAt).toBe(
      'The date received cannot be in the future',
    );
  });

  it('requires a real due date', () => {
    expect(errorsOf({ ...base, expectedDeliveryAt: '' }).expectedDeliveryAt).toBe('Choose a due date');
    expect(errorsOf({ ...base, expectedDeliveryAt: '01/12/2026' }).expectedDeliveryAt).toBe('Use the date picker');
    expect(errorsOf({ ...base, expectedDeliveryAt: '2026-02-30' }).expectedDeliveryAt).toBe('That date does not exist');
  });

  it('allows a due date in the past — jobs can be logged late', () => {
    expect(validateProjectForm({ ...base, expectedDeliveryAt: '2026-01-05' }).success).toBe(true);
  });

  it('accepts a proposed start inside the window, both ends included', () => {
    expect(validateProjectForm({ ...base, proposedStartAt: '2026-11-20' }).success).toBe(true);
    expect(validateProjectForm({ ...base, proposedStartAt: '2026-12-01' }).success).toBe(true);
  });

  it('rejects a start before the date received', () => {
    expect(errorsOf({ ...base, proposedStartAt: '2026-11-19' }).proposedStartAt).toBe(
      'Start cannot be before the date received',
    );
  });

  it('rejects a start after the due date', () => {
    expect(errorsOf({ ...base, proposedStartAt: '2026-12-02' }).proposedStartAt).toBe(
      'Start must be on or before the due date',
    );
  });

  it('rejects a malformed proposed start', () => {
    expect(errorsOf({ ...base, proposedStartAt: '25/11/2026' }).proposedStartAt).toBe('Use the date picker');
  });

  it('caps the free-text fields', () => {
    expect(errorsOf({ ...base, notes: 'x'.repeat(501) }).notes).toBe('Keep notes under 500 characters');
  });

  it('validates amount charged and part payment', () => {
    const ok = validateProjectForm({ ...base, amountCharged: '85000', depositPaid: '40000' });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.parsedAmountCharged).toBe(85000);
      expect(ok.data.parsedDepositPaid).toBe(40000);
    }

    expect(errorsOf({ ...base, amountCharged: 'abc' }).amountCharged).toBe('Enter a valid Naira amount');
    expect(errorsOf({ ...base, amountCharged: '50000', depositPaid: '60000' }).depositPaid).toBe(
      'Part payment cannot be more than the amount charged',
    );
  });
});

describe('toProjectFormValues (edit prefill)', () => {
  it('round-trips a stored project through the schema', () => {
    const values = toProjectFormValues({
      name: 'Wedding gown',
      orderReceivedAt: '2026-11-20',
      proposedStartAt: '2026-11-24',
      expectedDeliveryAt: '2026-12-01',
      amountCharged: 120000,
      description: 'Ivory satin',
      notes: 'Beading only on the bodice',
    });

    expect(values.instructions).toBe('');
    expect(values.amountCharged).toBe('120000');

    const result = validateProjectForm(values);
    if (!result.success) throw new Error(JSON.stringify(result.errors));
    expect(result.data).toMatchObject({
      name: 'Wedding gown',
      orderReceivedAt: '2026-11-20',
      proposedStartAt: '2026-11-24',
      expectedDeliveryAt: '2026-12-01',
      parsedAmountCharged: 120000,
      description: 'Ivory satin',
      notes: 'Beading only on the bodice',
    });
  });

  it('fills blanks for everything optional', () => {
    const values = toProjectFormValues({
      name: 'Kaftan',
      orderReceivedAt: '2026-11-20',
      expectedDeliveryAt: '2026-11-30',
    });
    expect(values).toEqual({
      name: 'Kaftan',
      orderReceivedAt: '2026-11-20',
      proposedStartAt: '',
      expectedDeliveryAt: '2026-11-30',
      quantity: '1',
      unitPrice: '',
      amountCharged: '',
      depositPaid: '',
      assignedStaffId: '',
      assignedStaffName: '',
      description: '',
      instructions: '',
      notes: '',
    });
  });
});

describe('toNewProject', () => {
  it('keeps the received date the tailor chose and drops empty optionals', () => {
    const result = validateProjectForm({ ...base, instructions: '  ' });
    if (!result.success) throw new Error('expected valid');

    const input = toNewProject('cus_1', result.data);
    expect(input.customerId).toBe('cus_1');
    expect(input.name).toBe('Wedding gown');
    expect(input.orderReceivedAt).toBe('2026-11-20');
    expect(input.proposedStartAt).toBeUndefined();
    expect(input.expectedDeliveryAt).toBe('2026-12-01');
    expect(input.amountCharged).toBeUndefined();
    expect(input.depositPaid).toBeUndefined();
    expect(input.instructions).toBeUndefined();
    expect(input.description).toBeUndefined();
    expect(input.categoryId).toBeUndefined();
  });

  it('carries a proposed start and payment figures when provided', () => {
    const result = validateProjectForm({
      ...base,
      proposedStartAt: '2026-11-25',
      amountCharged: '50000',
      depositPaid: '25000',
    });
    if (!result.success) throw new Error('expected valid');
    const created = toNewProject('cus_1', result.data);
    expect(created.proposedStartAt).toBe('2026-11-25');
    expect(created.amountCharged).toBe(50000);
    expect(created.depositPaid).toBe(25000);
  });

  it('links the garment the job is for (R2.2)', () => {
    const result = validateProjectForm(base);
    if (!result.success) throw new Error('expected valid');
    expect(toNewProject('cus_1', result.data, 'cat_women_gown').categoryId).toBe('cat_women_gown');
  });

  it('supports multiple initial part payments and blocks exceeding total charge', () => {
    const ok = validateProjectForm({
      ...base,
      amountCharged: '90000',
      depositPaid: '30000',
      partPayments: [{ amount: '25000', entryDate: '2026-11-21', notes: 'Transfer' }],
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      const created = toNewProject('cus_1', ok.data);
      expect(created.initialPayments).toEqual([
        { amount: 30000, entryDate: '2026-11-20' },
        { amount: 25000, entryDate: '2026-11-21', notes: 'Transfer' },
      ]);
    }

    const over = validateProjectForm({
      ...base,
      amountCharged: '50000',
      depositPaid: '30000',
      partPayments: [{ amount: '25000', entryDate: '2026-11-21', notes: '' }],
    });
    expect(over.success).toBe(false);
    if (!over.success) {
      expect(over.errors.partPaymentsTotal).toBe('Total part payments cannot exceed the amount charged');
    }
  });
});

