import type { CategoryField, Unit } from '@/data';
import { formatLongDate } from '@/lib/date';

export interface TailorBriefInput {
  businessName?: string;
  projectName: string;
  quantity?: number;
  categoryName?: string;
  unit: Unit;
  fields: CategoryField[];
  measurementData?: Record<string, number | string | null>;
  expectedDeliveryAt?: string;
  description?: string;
  instructions?: string;
}

/**
 * Formats a clean WhatsApp-ready tailoring brief for an external or in-house tailor.
 * Intentionally omits customer phone numbers and charged Naira prices for studio privacy.
 */
export function buildTailorBriefMessage({
  businessName,
  projectName,
  quantity,
  categoryName,
  unit,
  fields,
  measurementData,
  expectedDeliveryAt,
  description,
  instructions,
}: TailorBriefInput): string {
  const studio = businessName?.trim() || 'DIOKS Studio';
  const qty = quantity && quantity > 1 ? ` (Qty: ${quantity})` : '';
  const unitShort = unit === 'inches' ? 'in' : 'cm';

  const lines: string[] = [
    `*TAILORING JOB BRIEF — ${studio}*`,
    `Job: ${projectName.trim()}${qty}`,
  ];

  if (expectedDeliveryAt) {
    lines.push(`Due date: ${formatLongDate(expectedDeliveryAt)}`);
  }

  if (categoryName) {
    lines.push(`Garment: ${categoryName} (${unitShort})`);
  }

  if (fields.length > 0 && measurementData) {
    const measuredLines = fields
      .map((field) => {
        const val = measurementData[field.id];
        if (val === null || val === undefined || val === '') return null;
        return `• ${field.label}: ${val} ${unitShort}`;
      })
      .filter((line): line is string => Boolean(line));

    if (measuredLines.length > 0) {
      lines.push('');
      lines.push('*Measurements*');
      lines.push(...measuredLines);
    }
  }

  if (description?.trim()) {
    lines.push('');
    lines.push(`Style / details: ${description.trim()}`);
  }

  if (instructions?.trim()) {
    lines.push('');
    lines.push(`Sewing instructions: ${instructions.trim()}`);
  }

  lines.push('');
  lines.push(`Shared by ${studio}`);
  return lines.join('\n');
}
