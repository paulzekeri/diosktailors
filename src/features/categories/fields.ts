/**
 * Category field maths (R2.2). Two rules this module exists to protect:
 *  1. a field's `id` is **permanent** and a rename only changes `label`, so saved
 *     numbers can never be orphaned;
 *  2. a field that holds values is **archived**, never deleted.
 * Custom fields get a stable `custom_<slug>` id.
 */
import type { CategoryField, FieldGroup, Unit } from '@/data/types';

export const FIELD_LABEL_MAX = 40;
const CUSTOM_PREFIX = 'custom_';

export function slugifyLabel(label: string): string {
  const slug = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return slug || 'field';
}

/** Stable id for a new custom field: `custom_<slug>`, then `_2`, `_3`… on collision. */
export function customFieldId(fields: CategoryField[], label: string): string {
  const base = `${CUSTOM_PREFIX}${slugifyLabel(label)}`;
  if (!fields.some((field) => field.id === base)) return base;

  let attempt = 2;
  while (fields.some((field) => field.id === `${base}_${attempt}`)) attempt += 1;
  return `${base}_${attempt}`;
}

export function nextOrder(fields: CategoryField[]): number {
  return fields.reduce((max, field) => Math.max(max, field.order), 0) + 1;
}

export function orderedFields(fields: CategoryField[]): CategoryField[] {
  return [...fields].sort((a, b) => a.order - b.order);
}

/** Fields the entry form shows — archived ones keep their numbers but leave the form. */
export function activeFields(fields: CategoryField[]): CategoryField[] {
  return orderedFields(fields.filter((field) => !field.archivedAt));
}

export interface NewFieldInput {
  label: string;
  group: FieldGroup;
  type?: 'number' | 'text';
  unit?: Unit;
  required?: boolean;
  /** Body-diagram hotspot (R2.2f). */
  bodyAnchor?: string;
}

export function createField(fields: CategoryField[], input: NewFieldInput): CategoryField {
  return {
    id: customFieldId(fields, input.label),
    label: input.label.trim(),
    group: input.group,
    type: input.type ?? 'number',
    unit: input.unit,
    required: input.required ?? false,
    order: nextOrder(fields),
    bodyAnchor: input.bodyAnchor,
  };
}

/** Rename only. The id never moves — that is the history guarantee, in one line. */
export function renameField(fields: CategoryField[], id: string, label: string): CategoryField[] {
  return fields.map((field) => (field.id === id ? { ...field, label: label.trim() } : field));
}

export function setFieldRequired(
  fields: CategoryField[],
  id: string,
  required: boolean,
): CategoryField[] {
  return fields.map((field) => (field.id === id ? { ...field, required } : field));
}

/** Swaps a field with its neighbour and renumbers, so order stays 1..n with no gaps. */
export function moveField(fields: CategoryField[], id: string, direction: -1 | 1): CategoryField[] {
  const ordered = orderedFields(fields);
  const index = ordered.findIndex((field) => field.id === id);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= ordered.length) return fields;

  const swapped = [...ordered];
  const moved = swapped[index];
  swapped[index] = swapped[target];
  swapped[target] = moved;

  return swapped.map((field, position) => ({ ...field, order: position + 1 }));
}

/** Soft delete. Never a hard delete: the values stay in every saved measurement. */
export function archiveField(fields: CategoryField[], id: string): CategoryField[] {
  return fields.map((field) =>
    field.id === id ? { ...field, archivedAt: new Date().toISOString() } : field,
  );
}

export function restoreField(fields: CategoryField[], id: string): CategoryField[] {
  return fields.map((field) => {
    if (field.id !== id) return field;
    const { archivedAt: _archived, ...rest } = field;
    return rest;
  });
}

/** Ids that already hold a value in at least one saved measurement. */
export function fieldsWithValues(
  fields: CategoryField[],
  rows: ReadonlyArray<{ data: Record<string, unknown> }>,
): string[] {
  const used = new Set<string>();
  for (const row of rows) {
    for (const [id, value] of Object.entries(row.data)) {
      if (value !== null && value !== undefined && value !== '') used.add(id);
    }
  }
  return fields.filter((field) => used.has(field.id)).map((field) => field.id);
}

/** Case-insensitive duplicate check, ignoring the field being edited. */
export function duplicateLabel(
  fields: CategoryField[],
  label: string,
  exceptId?: string,
): CategoryField | undefined {
  const target = label.trim().toLowerCase();
  return fields.find((field) => field.id !== exceptId && field.label.trim().toLowerCase() === target);
}
