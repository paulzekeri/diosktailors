/**
 * Project form validation (screen 25). Delivery dates may be in the past — a
 * tailor can log a job that is already late — but the date must be real.
 */
import { z } from 'zod';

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
  description: z.string().trim().max(TEXT_MAX, `Keep the description under ${TEXT_MAX} characters`),
  instructions: z.string().trim().max(TEXT_MAX, `Keep the instructions under ${TEXT_MAX} characters`),
  notes: z.string().trim().max(TEXT_MAX, `Keep notes under ${TEXT_MAX} characters`),
});

export type ProjectFormValues = z.input<typeof projectFormSchema>;
export type ValidProjectForm = z.output<typeof projectFormSchema>;

export const EMPTY_PROJECT_FORM: ProjectFormValues = {
  name: '',
  orderReceivedAt: '',
  proposedStartAt: '',
  expectedDeliveryAt: '',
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
  const { orderReceivedAt, proposedStartAt, expectedDeliveryAt } = result.data;
  const errors: FieldErrors = {};
  if (proposedStartAt && proposedStartAt < orderReceivedAt) {
    errors.proposedStartAt = 'Start cannot be before the date received';
  } else if (proposedStartAt && proposedStartAt > expectedDeliveryAt) {
    errors.proposedStartAt = 'Start must be on or before the due date';
  }
  if (Object.keys(errors).length > 0) return { success: false, errors };

  return { success: true, data: result.data };
}

/**
 * Repository input. Status is left to the repository (`pending`); the screen passes
 * the **garment** the job is for (R2.2), so the job can print its measurements.
 */
export function toNewProject(customerId: string, values: ValidProjectForm, categoryId?: string) {
  return {
    customerId,
    name: values.name,
    categoryId: categoryId || undefined,
    orderReceivedAt: values.orderReceivedAt,
    proposedStartAt: values.proposedStartAt || undefined,
    expectedDeliveryAt: values.expectedDeliveryAt,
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
  description?: string;
  instructions?: string;
  notes?: string;
}): ProjectFormValues {
  return {
    name: project.name,
    orderReceivedAt: project.orderReceivedAt,
    proposedStartAt: project.proposedStartAt ?? '',
    expectedDeliveryAt: project.expectedDeliveryAt,
    description: project.description ?? '',
    instructions: project.instructions ?? '',
    notes: project.notes ?? '',
  };
}
