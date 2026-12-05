import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Unit } from '@/data/types';
import type { MeasurementDraft } from './validation';

/**
 * Local draft persistence for the measurement form (§4.6.4: "Drafts persist
 * locally"). One draft per customer **and garment** (R2.2) — measuring a gown must
 * not overwrite the half-typed trouser. Saving clears it. Never throws: a corrupt
 * or missing draft just means the form starts empty.
 */
const PREFIX = 'dioks.measurement.draft.v2.';

export interface StoredDraft {
  values: MeasurementDraft;
  unit: Unit;
  updatedAt: string;
}

export function draftKey(customerId: string, categoryId: string): string {
  return `${PREFIX}${customerId}.${categoryId}`;
}

export async function loadDraft(customerId: string, categoryId: string): Promise<StoredDraft | null> {
  try {
    const raw = await AsyncStorage.getItem(draftKey(customerId, categoryId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredDraft;
    if (!parsed || typeof parsed !== 'object' || !parsed.values) return null;
    return {
      values: parsed.values,
      unit: parsed.unit === 'cm' ? 'cm' : 'inches',
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export async function saveDraft(
  customerId: string,
  categoryId: string,
  values: MeasurementDraft,
  unit: Unit,
): Promise<void> {
  try {
    const draft: StoredDraft = { values, unit, updatedAt: new Date().toISOString() };
    await AsyncStorage.setItem(draftKey(customerId, categoryId), JSON.stringify(draft));
  } catch {
    /* a full device or private mode must never block measuring */
  }
}

export async function clearDraft(customerId: string, categoryId: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(draftKey(customerId, categoryId));
  } catch {
    /* ignore */
  }
}
