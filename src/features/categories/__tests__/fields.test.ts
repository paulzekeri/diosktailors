import { describe, expect, it } from 'vitest';

import type { CategoryField } from '@/data/types';

import {
  activeFields,
  archiveField,
  createField,
  customFieldId,
  duplicateLabel,
  fieldsWithValues,
  moveField,
  renameField,
  setFieldRequired,
  slugifyLabel,
} from '../fields';

const field = (id: string, label: string, order: number, extra: Partial<CategoryField> = {}): CategoryField => ({
  id,
  label,
  group: 'upper',
  type: 'number',
  unit: 'inches',
  required: false,
  order,
  ...extra,
});

const FIELDS: CategoryField[] = [field('neck', 'Neck', 1), field('chest', 'Chest', 2), field('waist', 'Waist', 3)];

describe('category fields (R2.2)', () => {
  it('slugs a label for a stable custom id', () => {
    expect(slugifyLabel('Collar stand')).toBe('collar_stand');
    expect(slugifyLabel('  Sleeve (left)  ')).toBe('sleeve_left');
    expect(slugifyLabel('***')).toBe('field');
  });

  it('prefixes custom ids and never collides', () => {
    expect(customFieldId([], 'Collar stand')).toBe('custom_collar_stand');
    const existing = [field('custom_collar_stand', 'Collar stand', 1)];
    expect(customFieldId(existing, 'Collar stand')).toBe('custom_collar_stand_2');
    expect(customFieldId([...existing, field('custom_collar_stand_2', 'Again', 2)], 'Collar stand')).toBe(
      'custom_collar_stand_3',
    );
  });

  it('appends new fields after the last one', () => {
    const created = createField(FIELDS, { label: 'Ankle', group: 'lower' });
    expect(created.order).toBe(4);
    expect(created.id).toBe('custom_ankle');
    expect(created.required).toBe(false);
  });

  it('renames without moving the id — the history guarantee', () => {
    const renamed = renameField(FIELDS, 'chest', 'Chest (full)');
    expect(renamed.find((f) => f.id === 'chest')?.label).toBe('Chest (full)');
    expect(renamed.map((f) => f.id)).toEqual(FIELDS.map((f) => f.id));
  });

  it('toggles required without touching the label', () => {
    const next = setFieldRequired(FIELDS, 'neck', true);
    expect(next.find((f) => f.id === 'neck')?.required).toBe(true);
    expect(next.find((f) => f.id === 'neck')?.label).toBe('Neck');
  });

  it('moves a field and renumbers 1..n without gaps', () => {
    const moved = moveField(FIELDS, 'waist', -1);
    expect(moved.map((f) => f.id)).toEqual(['neck', 'waist', 'chest']);
    expect(moved.map((f) => f.order)).toEqual([1, 2, 3]);

    // A move off the end is a no-op, not a corruption.
    expect(moveField(FIELDS, 'neck', -1).map((f) => f.id)).toEqual(['neck', 'chest', 'waist']);
  });

  it('archives instead of deleting, so saved numbers keep a definition', () => {
    const archived = archiveField(FIELDS, 'chest');
    const target = archived.find((f) => f.id === 'chest');
    expect(target?.archivedAt).toBeTruthy();
    expect(archived).toHaveLength(3);
    expect(activeFields(archived).map((f) => f.id)).toEqual(['neck', 'waist']);
  });

  it('reports which fields already hold values', () => {
    expect(fieldsWithValues(FIELDS, [{ data: { chest: 40, waist: null } }])).toEqual(['chest']);
  });

  it('finds a duplicate label, ignoring case and the field being edited', () => {
    expect(duplicateLabel(FIELDS, 'chest')?.id).toBe('chest');
    expect(duplicateLabel(FIELDS, 'chest', 'chest')).toBeUndefined();
    expect(duplicateLabel(FIELDS, 'Ankle')).toBeUndefined();
  });
});
