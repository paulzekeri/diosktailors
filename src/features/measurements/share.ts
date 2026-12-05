/**
 * Sharing a customer's measurements with a colleague (R2.2d).
 *
 * The message body comes from the business's editable `measurement_share` template,
 * so a tailor can put their own wording around it. Only fields that actually hold a
 * number are printed — a half-filled garment never ships blanks to a colleague.
 */
import type { Category, CategoryMeasurement, CategoryGender } from '@/data';
import { renderTemplate, type TemplateValues } from '@/features/whatsapp/templates';
import { formatMeasurement } from '@/lib/units';

export const GENDER_COPY: Record<CategoryGender, string> = {
  male: 'men',
  female: 'women',
  unisex: 'every customer',
};

/** "Chest 40 · Waist 34½ · Sleeve 24" — garment order, blanks dropped. */
export function measurementSummary(
  category: Category,
  measurement: Pick<CategoryMeasurement, 'data' | 'unit'>,
): string {
  return [...category.fields]
    .filter((field) => !field.archivedAt)
    .sort((a, b) => a.order - b.order)
    .map((field) => {
      const value = measurement.data[field.id];
      if (typeof value !== 'number') return null;
      return `${field.label} ${formatMeasurement(value, measurement.unit)}`;
    })
    .filter((entry): entry is string => entry !== null)
    .join(' · ');
}

export interface ShareMessageInput {
  /** The saved `measurement_share` template body. */
  body: string;
  customerName: string;
  category: Category;
  measurement: Pick<CategoryMeasurement, 'data' | 'unit' | 'updatedAt'>;
  businessName: string;
  /** Pre-formatted "3 Dec" — the caller owns date formatting. */
  dateLabel: string;
}

export function measurementShareValues(input: ShareMessageInput): TemplateValues {
  const { customerName, category, measurement, businessName, dateLabel } = input;
  return {
    customer: customerName.trim().split(/\s+/)[0] ?? '',
    category: category.name,
    gender: GENDER_COPY[category.gender],
    fields: measurementSummary(category, measurement),
    date: dateLabel,
    business: businessName,
    project: category.name,
  };
}

export function buildMeasurementShareMessage(input: ShareMessageInput): string {
  return renderTemplate(input.body, measurementShareValues(input)).trim();
}
