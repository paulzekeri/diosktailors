import { z } from 'zod';

import type { FinanceEntryType, FinanceSource } from '@/data';
import { isRealISODate, todayISO } from '@/lib/date';
import { zodFieldErrors, type FieldErrors } from '@/lib/forms';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function parseCurrencyInput(raw: string): number | null {
  const cleaned = raw.replace(/[,\s₦]/g, '').trim();
  if (!cleaned) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return NaN;
  return Math.round(Number(cleaned));
}

export interface FinanceFormValues {
  type: FinanceEntryType;
  source: FinanceSource;
  title: string;
  amount: string;
  entryDate: string;
  projectId: string;
  notes: string;
}

export interface ValidFinanceForm {
  type: FinanceEntryType;
  source: FinanceSource;
  title: string;
  amount: number;
  entryDate: string;
  projectId?: string;
  notes?: string;
}

const financeFormSchema = z.object({
  type: z.enum(['income', 'expense']),
  source: z.enum(['job_payment', 'item_sale', 'other_income', 'general', 'materials', 'outside_work', 'operations']),
  title: z.string().trim().min(2, 'Enter a short description').max(80, 'Keep description under 80 characters'),
  amount: z.string().trim().min(1, 'Enter the amount in Naira'),
  entryDate: z
    .string()
    .trim()
    .min(1, 'Choose the date')
    .refine((value) => ISO_DATE.test(value), { error: 'Use YYYY-MM-DD' })
    .refine((value) => isRealISODate(value), { error: 'That date does not exist' })
    .refine((value) => value <= todayISO(), { error: 'Date cannot be in the future' }),
  projectId: z.string().trim(),
  notes: z.string().trim().max(300, 'Keep notes under 300 characters'),
});

export function validateFinanceForm(values: FinanceFormValues):
  | { success: true; data: ValidFinanceForm }
  | { success: false; errors: FieldErrors } {
  const parsed = financeFormSchema.safeParse(values);
  if (!parsed.success) return { success: false, errors: zodFieldErrors(parsed.error) };

  const numeric = parseCurrencyInput(parsed.data.amount);
  if (numeric === null || Number.isNaN(numeric) || numeric <= 0) {
    return { success: false, errors: { amount: 'Enter a valid amount greater than ₦0' } };
  }

  return {
    success: true,
    data: {
      type: parsed.data.type,
      source: parsed.data.source,
      title: parsed.data.title,
      amount: numeric,
      entryDate: parsed.data.entryDate,
      projectId: parsed.data.projectId || undefined,
      notes: parsed.data.notes || undefined,
    },
  };
}

export interface PaymentSheetValues {
  amountCharged: string;
  paymentAmount: string;
  entryDate: string;
  notes: string;
}

export function validatePaymentSheet(values: PaymentSheetValues):
  | {
      success: true;
      data: { amountCharged?: number; paymentAmount: number; entryDate: string; notes?: string };
    }
  | { success: false; errors: FieldErrors } {
  const errors: FieldErrors = {};

  const chargedParsed = parseCurrencyInput(values.amountCharged);
  if (values.amountCharged.trim() && (chargedParsed === null || Number.isNaN(chargedParsed) || chargedParsed < 0)) {
    errors.amountCharged = 'Enter a valid Naira amount';
  }

  const payParsed = parseCurrencyInput(values.paymentAmount);
  if (values.paymentAmount.trim() && (payParsed === null || Number.isNaN(payParsed) || payParsed <= 0)) {
    errors.paymentAmount = 'Enter an amount greater than ₦0';
  }

  if (!values.amountCharged.trim() && !values.paymentAmount.trim()) {
    errors.paymentAmount = 'Enter an amount charged or payment received';
  }

  if (!values.entryDate.trim()) {
    errors.entryDate = 'Choose the payment date';
  } else if (!ISO_DATE.test(values.entryDate.trim()) || !isRealISODate(values.entryDate.trim())) {
    errors.entryDate = 'That date does not exist';
  } else if (values.entryDate.trim() > todayISO()) {
    errors.entryDate = 'Payment date cannot be in the future';
  }

  if (values.notes.trim().length > 300) {
    errors.notes = 'Keep notes under 300 characters';
  }

  if (Object.keys(errors).length > 0) return { success: false, errors };

  return {
    success: true,
    data: {
      amountCharged: chargedParsed ?? undefined,
      paymentAmount: payParsed ?? 0,
      entryDate: values.entryDate.trim(),
      notes: values.notes.trim() || undefined,
    },
  };
}
