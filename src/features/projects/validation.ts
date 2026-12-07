/**
 * Project form validation (screen 25). Delivery dates may be in the past — a
 * tailor can log a job that is already late — but the date must be real.
 */
import { z } from 'zod';

import { parseCurrencyInput } from '@/features/finance/validation';
import { isRealISODate, todayISO } from '@/lib/date';
import { zodFieldErrors, type FieldErrors } from '@/lib/forms';

const TEXT_MAX = 500;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const projectFormSchema = z.object({
  name: z.string().trim().min(2, 'Give the job a name').max(80, 'Keep the name under 80 characters'),
  orderReceivedAt: z
    .string()
    .trim()
    .min(1, 'Choose the date you received the job')
    .refine((value) => ISO_DATE.test(value), { error: 'Use the date picker' })
    .refine((value) => isRealISODate(value), { error: 'That date does not exist' })
    .refine((value) => value <= todayISO(), { error: 'The date received cannot be in the future' }),
  /** Blank means "not planned yet"; the ordering rule is checked in validateProjectForm. */
  proposedStartAt: z
    .string()
    .trim()
    .refine((value) => !value || ISO_DATE.test(value), { error: 'Use the date picker' })
    .refine((value) => !value || isRealISODate(value), { error: 'That date does not exist' }),
  expectedDeliveryAt: z
    .string()
    .trim()
    .min(1, 'Choose a due date')
    .refine((value) => ISO_DATE.test(value), { error: 'Use the date picker' })
    .refine((value) => isRealISODate(value), { error: 'That date does not exist' }),
  amountCharged: z.string().trim(),
  depositPaid: z.string().trim(),
  description: z.string().trim().max(TEXT_MAX, `Keep the description under ${TEXT_MAX} characters`),
  instructions: z.string().trim().max(TEXT_MAX, `Keep the instructions under ${TEXT_MAX} characters`),
  notes: z.string().trim().max(TEXT_MAX, `Keep notes under ${TEXT_MAX} characters`),
});

export interface ProjectPaymentDraft {
  amount: string;
  entryDate: string;
  notes: string;
}

export type ProjectFormValues = z.input<typeof projectFormSchema> & {
  partPayments?: ProjectPaymentDraft[];
};

export type ValidProjectForm = z.output<typeof projectFormSchema> & {
  parsedAmountCharged?: number;
  parsedDepositPaid?: number;
  parsedInitialPayments?: Array<{ amount: number; entryDate: string; notes?: string }>;
};

export const EMPTY_PROJECT_FORM: ProjectFormValues = {
  name: '',
  orderReceivedAt: '',
  proposedStartAt: '',
  expectedDeliveryAt: '',
  amountCharged: '',
  depositPaid: '',
  description: '',
  instructions: '',
  notes: '',
};

export function validateProjectForm(values: ProjectFormValues):
  | { success: true; data: ValidProjectForm }
  | { success: false; errors: FieldErrors } {
  const result = projectFormSchema.safeParse(values);
  if (!result.success) return { success: false, errors: zodFieldErrors(result.error) };

  /**
   * The ordering rule spans three fields, so it lives here rather than on any one
   * of them: received ≤ proposed start ≤ due. ISO dates compare correctly as strings.
   */
  const { orderReceivedAt, proposedStartAt, expectedDeliveryAt, amountCharged, depositPaid } = result.data;
  const errors: FieldErrors = {};
  if (proposedStartAt && proposedStartAt < orderReceivedAt) {
    errors.proposedStartAt = 'Start cannot be before the date received';
  } else if (proposedStartAt && proposedStartAt > expectedDeliveryAt) {
    errors.proposedStartAt = 'Start must be on or before the due date';
  }

  const parsedCharged = parseCurrencyInput(amountCharged);
  if (amountCharged && (parsedCharged === null || Number.isNaN(parsedCharged) || parsedCharged < 0)) {
    errors.amountCharged = 'Enter a valid Naira amount';
  }

  const parsedDeposit = parseCurrencyInput(depositPaid);
  if (depositPaid && (parsedDeposit === null || Number.isNaN(parsedDeposit) || parsedDeposit < 0)) {
    errors.depositPaid = 'Enter a valid Naira amount';
  }

  const extraDrafts = values.partPayments ?? [];
  const parsedExtras: Array<{ amount: number; entryDate: string; notes?: string }> = [];
  let extraSum = 0;

  extraDrafts.forEach((draft, idx) => {
    const hasInput = Boolean(draft.amount.trim() || draft.notes.trim());
    if (!hasInput) return;

    const amt = parseCurrencyInput(draft.amount);
    if (amt === null || Number.isNaN(amt) || amt <= 0) {
      errors[`partPayment_${idx}_amount`] = 'Enter an amount greater than ₦0';
    } else {
      extraSum += amt;
    }

    const d = draft.entryDate.trim() || orderReceivedAt || todayISO();
    if (!ISO_DATE.test(d) || !isRealISODate(d)) {
      errors[`partPayment_${idx}_date`] = 'That date does not exist';
    } else if (d > todayISO()) {
      errors[`partPayment_${idx}_date`] = 'Payment date cannot be in the future';
    }

    if (draft.notes.trim().length > 200) {
      errors[`partPayment_${idx}_notes`] = 'Keep note under 200 characters';
    }

    if (amt !== null && !Number.isNaN(amt) && amt > 0) {
      parsedExtras.push({
        amount: amt,
        entryDate: d,
        notes: draft.notes.trim() || undefined,
      });
    }
  });

  const depositValid = parsedDeposit !== null && !Number.isNaN(parsedDeposit) && parsedDeposit > 0 ? parsedDeposit : 0;
  const totalPaid = depositValid + extraSum;

  if (
    totalPaid > 0 &&
    parsedCharged !== null &&
    !Number.isNaN(parsedCharged) &&
    parsedCharged > 0 &&
    totalPaid > parsedCharged
  ) {
    if (extraDrafts.length === 0) {
      errors.depositPaid = 'Part payment cannot be more than the amount charged';
    } else {
      errors.partPaymentsTotal = 'Total part payments cannot exceed the amount charged';
    }
  }

  if (Object.keys(errors).length > 0) return { success: false, errors };

  const initialPayments: Array<{ amount: number; entryDate: string; notes?: string }> = [];
  if (depositValid > 0) {
    initialPayments.push({
      amount: depositValid,
      entryDate: orderReceivedAt || todayISO(),
    });
  }
  initialPayments.push(...parsedExtras);

  return {
    success: true,
    data: {
      ...result.data,
      parsedAmountCharged: parsedCharged && parsedCharged > 0 ? parsedCharged : undefined,
      parsedDepositPaid: depositValid > 0 ? depositValid : undefined,
      parsedInitialPayments: initialPayments.length > 0 ? initialPayments : undefined,
    },
  };
}

/**
 * Repository input. Status is left to the repository (`pending`); the screen passes
 * the **garment** the job is for (R2.2), so the job can print its measurements.
 */
export function toNewProject(customerId: string, values: ValidProjectForm, categoryId?: string) {
  const hasMultipleOrExtra =
    values.parsedInitialPayments &&
    (values.parsedInitialPayments.length > 1 ||
      (values.parsedInitialPayments.length === 1 && !values.parsedDepositPaid));

  return {
    customerId,
    name: values.name,
    categoryId: categoryId || undefined,
    orderReceivedAt: values.orderReceivedAt,
    proposedStartAt: values.proposedStartAt || undefined,
    expectedDeliveryAt: values.expectedDeliveryAt,
    amountCharged: values.parsedAmountCharged,
    depositPaid: values.parsedDepositPaid,
    ...(hasMultipleOrExtra ? { initialPayments: values.parsedInitialPayments } : {}),
    description: values.description || undefined,
    instructions: values.instructions || undefined,
    notes: values.notes || undefined,
  };
}

/** Prefill the edit form from a stored project. */
export function toProjectFormValues(project: {
  name: string;
  orderReceivedAt: string;
  proposedStartAt?: string;
  expectedDeliveryAt: string;
  amountCharged?: number;
  description?: string;
  instructions?: string;
  notes?: string;
}): ProjectFormValues {
  return {
    name: project.name,
    orderReceivedAt: project.orderReceivedAt,
    proposedStartAt: project.proposedStartAt ?? '',
    expectedDeliveryAt: project.expectedDeliveryAt,
    amountCharged: project.amountCharged && project.amountCharged > 0 ? String(project.amountCharged) : '',
    depositPaid: '',
    description: project.description ?? '',
    instructions: project.instructions ?? '',
    notes: project.notes ?? '',
  };
}
