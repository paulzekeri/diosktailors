import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { MeasurementInput } from '@/components/ui/MeasurementInput';
import { PaywallNotice } from '@/components/ui/PaywallNotice';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { Wash } from '@/components/ui/Wash';
import {
  repositoryErrorCopy,
  toRepositoryError,
  type CategoryField,
  type CategoryGender,
  type Unit,
} from '@/data';
import { useLiveCategories } from '@/features/categories/queries';
import { useCustomer } from '@/features/customers/queries';
import { BodyDiagram } from '@/features/measurements/BodyDiagram';
import { CategoryChooser } from '@/features/measurements/CategoryChooser';
import { clearDraft, loadDraft, saveDraft } from '@/features/measurements/draftStore';
import {
  useCategoryMeasurement,
  useCustomerMeasurements,
  useRemoveCategoryMeasurement,
  useSaveCategoryMeasurement,
} from '@/features/measurements/queries';
import {
  convertDraft,
  draftFromValues,
  groupFields,
  measurementProgress,
  validateMeasurement,
  type MeasurementDraft,
  type MeasurementErrors,
  type MeasurementValues,
} from '@/features/measurements/validation';
import { useReadOnly } from '@/features/subscription/queries';
import { formatShortDate } from '@/lib/date';
import { goBack } from '@/lib/navigation';
import { convert, formatMeasurementValue, roundForUnit } from '@/lib/units';
import { colors, layout, radius, spacing } from '@/theme';

const GENDER_COPY: Record<CategoryGender, string> = {
  male: 'men',
  female: 'women',
  unisex: 'every customer',
};

/**
 * Per-garment measurement entry screen. Save is an upsert — coming back edits the
 * same row instead of adding a version. Opened without `?category=`, the chooser
 * opens first so there is no dead end.
 */
export function NewMeasurementPage() {
  const { id: customerId } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const categoryParam = searchParams.get('category') ?? undefined;
  const navigate = useNavigate();
  const toast = useToast();

  const customer = useCustomer(customerId);
  const categories = useLiveCategories();
  const category = categories.data?.find((row) => row.id === categoryParam);
  const saved = useCategoryMeasurement(customerId, category?.id);
  const savedRows = useCustomerMeasurements(customerId);
  const saveMeasurement = useSaveCategoryMeasurement();
  const removeMeasurement = useRemoveCategoryMeasurement(customerId ?? '');
  const readOnly = useReadOnly();

  const [chooserOpen, setChooserOpen] = useState(!categoryParam);
  const [diagramOpen, setDiagramOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [unit, setUnit] = useState<Unit>('inches');
  const [draft, setDraft] = useState<MeasurementDraft>({});
  const [errors, setErrors] = useState<MeasurementErrors>({});
  const [restored, setRestored] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const fieldRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const initialisedFor = useRef<string | null>(null);
  const initialSnapshotRef = useRef<{ unit: Unit; values: MeasurementDraft } | null>(null);

  const fields = useMemo<CategoryField[]>(
    () =>
      [...(category?.fields ?? [])]
        .filter((field) => !field.archivedAt)
        .sort((a, b) => a.order - b.order),
    [category],
  );
  const sections = useMemo(() => groupFields(fields), [fields]);
  const ghostValues = useMemo<MeasurementValues>(
    () => (saved.data?.data as MeasurementValues | undefined) ?? {},
    [saved.data],
  );
  const isEditing = Boolean(saved.data);

  useEffect(() => {
    if (!customerId || !category?.id || categories.isLoading || saved.isLoading) return;
    if (initialisedFor.current === category.id) return;
    initialisedFor.current = category.id;
    setLoaded(false);
    setRestored(false);
    setErrors({});

    void (async () => {
      const stored = await loadDraft(customerId, category.id);
      const hasStoredValues = stored ? Object.values(stored.values).some((val) => Boolean(val?.trim())) : false;

      if (stored && hasStoredValues) {
        setDraft(stored.values);
        setUnit(stored.unit);
        setRestored(true);
        initialSnapshotRef.current = saved.data
          ? { unit: saved.data.unit, values: draftFromValues(fields, ghostValues, saved.data.unit) }
          : null;
      } else if (saved.data) {
        const prefilled = draftFromValues(fields, ghostValues, saved.data.unit);
        setDraft(prefilled);
        setUnit(saved.data.unit);
        initialSnapshotRef.current = { unit: saved.data.unit, values: prefilled };
      } else {
        setDraft({});
        initialSnapshotRef.current = null;
      }
      setLoaded(true);
    })();
  }, [customerId, category?.id, categories.isLoading, saved.isLoading, saved.data, fields, ghostValues]);

  useEffect(() => {
    if (!loaded || !customerId || !category?.id) return;
    const timer = setTimeout(() => {
      const baseline = initialSnapshotRef.current;
      const hasAnyValue = Object.values(draft).some((val) => Boolean(val?.trim()));
      const matchesBaseline =
        baseline !== null &&
        baseline.unit === unit &&
        fields.every((field) => (draft[field.id] ?? '') === (baseline.values[field.id] ?? ''));
      if (!hasAnyValue || matchesBaseline) {
        void clearDraft(customerId, category.id);
      } else {
        void saveDraft(customerId, category.id, draft, unit);
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [draft, unit, customerId, category?.id, loaded, fields]);

  const validation = useMemo(
    () => validateMeasurement(fields, draft, unit, { allowPartial: isEditing }),
    [fields, draft, unit, isEditing],
  );
  const progress = useMemo(
    () => measurementProgress(fields, validation.values),
    [fields, validation.values],
  );

  const takenCategoryIds = useMemo(
    () => [...new Set(savedRows.data?.map((row) => row.categoryId) ?? [])],
    [savedRows.data],
  );

  const savedOn = saved.data ? formatShortDate(saved.data.updatedAt) : null;
  const changedFieldsCount = useMemo(() => {
    const baseline = initialSnapshotRef.current;
    if (!baseline) return 0;
    return fields.filter((field) => (draft[field.id] ?? '') !== (baseline.values[field.id] ?? '')).length;
  }, [draft, fields]);

  function setField(fieldId: string, text: string) {
    setDraft((previous) => ({ ...previous, [fieldId]: text }));
    setErrors((previous) => ({ ...previous, [fieldId]: undefined }));
  }

  function useGhost(fieldId: string, value: number) {
    setField(fieldId, formatMeasurementValue(value, unit));
  }

  function copyLastValues() {
    setDraft(draftFromValues(fields, ghostValues, unit));
    setErrors({});
  }

  function changeUnit(next: Unit) {
    if (next === unit) return;
    setDraft((previous) => convertDraft(previous, unit, next));
    setUnit(next);
    setErrors({});
  }

  function scrollToSection(group: string) {
    const el = sectionRefs.current[group];
    const scroller = scrollRef.current;
    if (el && scroller) {
      scroller.scrollTo({ top: Math.max(0, el.offsetTop - spacing.lg), behavior: 'smooth' });
    }
  }

  function scrollToField(fieldId: string) {
    const el = fieldRefs.current[fieldId];
    const scroller = scrollRef.current;
    if (el && scroller) {
      scroller.scrollTo({ top: Math.max(0, el.offsetTop - spacing.lg), behavior: 'smooth' });
      const input = el.querySelector('input');
      if (input) setTimeout(() => input.focus(), 220);
      return;
    }
    const field = fields.find((entry) => entry.id === fieldId);
    if (field) scrollToSection(field.group);
  }

  function scrollToFirstInvalid() {
    const first = fields.find(
      (field) =>
        Boolean(validation.errors[field.id]) ||
        (field.required && validation.values[field.id] === null),
    );
    if (first) scrollToSection(first.group);
  }

  function save() {
    if (!customerId || !category) return;

    if (!validation.valid) {
      setErrors(validation.errors);
      const hasFieldErrors = Object.values(validation.errors).some(Boolean);
      toast.show({
        message:
          isEditing && validation.filled === 0 && !hasFieldErrors
            ? 'Enter at least one measurement, or clear this garment'
            : validation.requiredMissing > 0
              ? `Fill ${validation.requiredMissing} required ${
                  validation.requiredMissing === 1 ? 'field' : 'fields'
                }`
              : 'Check the highlighted fields',
        tone: 'danger',
      });
      scrollToFirstInvalid();
      return;
    }

    saveMeasurement.mutate(
      { customerId, categoryId: category.id, data: validation.values, unit },
      {
        onSuccess: () => {
          void clearDraft(customerId, category.id);
          toast.show({ message: `Saved · ${category.name}`, tone: 'success' });
          goBack(navigate, `/customers/${customerId}`);
        },
        onError: (error) => {
          toast.show({
            message: repositoryErrorCopy[toRepositoryError(error).code],
            tone: 'danger',
            duration: 6000,
          });
        },
      },
    );
  }

  function saveAsDraft() {
    if (!customerId || !category) return;
    void saveDraft(customerId, category.id, draft, unit);
    toast.show({ message: 'Draft saved on this device' });
  }

  function clearCategory() {
    if (!customerId || !category) return;
    removeMeasurement.mutate(category.id, {
      onSuccess: () => {
        void clearDraft(customerId, category.id);
        setDraft({});
        setConfirmClear(false);
        toast.show({ message: `${category.name} cleared · the garment stays in the list` });
      },
      onError: (error) => {
        setConfirmClear(false);
        toast.show({
          message: repositoryErrorCopy[toRepositoryError(error).code],
          tone: 'danger',
          duration: 6000,
        });
      },
    });
  }

  if (readOnly) return <PaywallNotice backTo={`/customers/${customerId ?? ''}`} />;

  const chooser = (
    <CategoryChooser
      visible={chooserOpen}
      onClose={() => {
        setChooserOpen(false);
        if (!categoryParam) goBack(navigate, `/customers/${customerId ?? ''}`);
      }}
      categories={categories.data ?? []}
      gender={customer.data?.gender}
      takenCategoryIds={takenCategoryIds}
      onSelect={(picked) => {
        setChooserOpen(false);
        if (picked.id === categoryParam) return;
        navigate(`/customers/${customerId}/measurements/new?category=${picked.id}`, { replace: true });
      }}
    />
  );

  if (!category) {
    return (
      <div style={{ position: 'relative', flex: 1, height: '100%', display: 'flex', flexDirection: 'column', backgroundColor: colors.canvas }}>
        {categories.isLoading ? (
          <Screen contentStyle={{ paddingTop: spacing.md, gap: spacing.lg }}>
            <Skeleton height={44} />
            <Skeleton height={44} />
          </Screen>
        ) : (
          <Screen contentStyle={{ paddingTop: spacing.xxl, justifyContent: 'center' }}>
            <EmptyState
              title={categoryParam ? 'Garment not found' : 'Pick a garment'}
              description={
                categoryParam
                  ? 'That garment is no longer in the catalogue. Choose another one.'
                  : 'Measurements are kept per garment — choose the one you are taking.'
              }
              actionLabel="Choose a garment"
              onAction={() => setChooserOpen(true)}
            />
          </Screen>
        )}
        {chooser}
      </div>
    );
  }

  return (
    <div
      style={{
        position: 'relative',
        flex: 1,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: colors.canvas,
        overflow: 'hidden',
      }}
    >
      <Wash variant="screen" />

      <div
        ref={scrollRef}
        className="no-scrollbar"
        style={{
          position: 'relative',
          flex: 1,
          overflowY: 'auto',
          overflowX: 'hidden',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            paddingTop: `calc(${spacing.md}px + env(safe-area-inset-top, 0px))`,
            paddingBottom: spacing.xxl,
            paddingLeft: layout.gutter,
            paddingRight: layout.gutter,
            gap: spacing.lg,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <button
              type="button"
              aria-label="Back"
              onClick={() => goBack(navigate, `/customers/${customerId}`)}
              style={{
                minHeight: layout.touchTarget,
                display: 'inline-flex',
                alignItems: 'center',
                background: 'none',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
              }}
            >
              <AppText variant="label" weight="semiBold" color={colors.primary}>
                ← Back
              </AppText>
            </button>
            <button
              type="button"
              aria-label="Change garment"
              onClick={() => setChooserOpen(true)}
              style={{
                minHeight: layout.touchTarget,
                display: 'inline-flex',
                alignItems: 'center',
                background: 'none',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
              }}
            >
              <AppText variant="label" weight="semiBold" color={colors.primary}>
                Change garment
              </AppText>
            </button>
          </div>

          <button
            type="button"
            aria-label="Body sketch and measurement guide"
            onClick={() => setDiagramOpen(true)}
            style={{
              minHeight: layout.touchTarget,
              display: 'inline-flex',
              alignItems: 'center',
              alignSelf: 'flex-start',
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
            }}
          >
            <AppText variant="caption" weight="semiBold" color={colors.primary}>
              Where to measure · {category.name} diagram →
            </AppText>
          </button>

          <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <Avatar name={customer.data?.fullName ?? 'Customer'} uri={customer.data?.photoUrl} size="md" />
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
              <AppText variant="h2" numberOfLines={1}>
                {category.name}
              </AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                {customer.data?.fullName ?? 'Customer'} · {GENDER_COPY[category.gender]} ·{' '}
                {savedOn ? `taken ${savedOn}` : 'not taken yet'}
              </AppText>
            </div>
          </div>

          {fields.length === 0 ? (
            <EmptyState
              title="No fields on this garment"
              description="Add the fields you measure under Settings → Categories, or measure this customer on Custom / Other."
              actionLabel="Go back"
              onAction={() => goBack(navigate, `/customers/${customerId}`)}
            />
          ) : (
            <>
              <SegmentedTabs
                accessibilityLabel="Measurement unit"
                value={unit}
                onChange={changeUnit}
                options={[
                  { value: 'inches', label: 'in' },
                  { value: 'cm', label: 'cm' },
                ]}
              />

              <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
                <div
                  style={{
                    height: 6,
                    borderRadius: radius.full,
                    backgroundColor: colors.surfaceMuted,
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${Math.round(progress.ratio * 100)}%`,
                      height: '100%',
                      borderRadius: radius.full,
                      backgroundColor: colors.primary,
                      transition: 'width 160ms ease',
                    }}
                  />
                </div>
                <AppText variant="caption" color={colors.inkMuted}>
                  {progress.filled} of {progress.total} filled
                </AppText>
              </div>

              {restored ? (
                <AppText variant="caption" color={colors.info} aria-live="polite">
                  Draft restored from this device · saving clears it
                </AppText>
              ) : savedOn ? (
                <AppText variant="caption" color={colors.inkMuted}>
                  Saved {savedOn} · edit only the field{changedFieldsCount === 1 ? '' : 's'} you need to change.
                </AppText>
              ) : null}

              {savedOn && progress.filled === 0 ? (
                <Button
                  label={`Use the values from ${savedOn}`}
                  variant="secondary"
                  onPress={copyLastValues}
                />
              ) : null}

              {sections.map((section) => (
                <div
                  key={section.group}
                  ref={(el) => {
                    sectionRefs.current[section.group] = el;
                  }}
                  style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}
                >
                  <AppText variant="h3">{section.label}</AppText>
                  {section.fields.map((field) => {
                    const ghost = ghostValues[field.id];
                    const displayGhost =
                      typeof ghost === 'number'
                        ? saved.data && saved.data.unit !== unit
                          ? roundForUnit(convert(ghost, saved.data.unit, unit), unit)
                          : ghost
                        : undefined;
                    return (
                      <div
                        key={field.id}
                        ref={(el) => {
                          fieldRefs.current[field.id] = el;
                        }}
                      >
                        <MeasurementInput
                          label={field.label}
                          value={draft[field.id] ?? ''}
                          onChangeText={(text) => setField(field.id, text)}
                          unit={unit}
                          ghost={displayGhost}
                          onUseGhost={displayGhost !== undefined ? () => useGhost(field.id, displayGhost) : undefined}
                          error={errors[field.id]}
                        />
                      </div>
                    );
                  })}
                </div>
              ))}

              {savedOn ? (
                <button
                  type="button"
                  aria-label={`Clear the ${category.name} measurements`}
                  onClick={() => setConfirmClear(true)}
                  style={{
                    minHeight: layout.touchTarget,
                    display: 'inline-flex',
                    alignItems: 'center',
                    alignSelf: 'flex-start',
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                  }}
                >
                  <AppText variant="caption" color={colors.danger}>
                    Clear this garment&apos;s measurements
                  </AppText>
                </button>
              ) : null}
            </>
          )}
        </div>
      </div>

      <div
        style={{
          position: 'relative',
          paddingLeft: layout.gutter,
          paddingRight: layout.gutter,
          paddingTop: spacing.md,
          paddingBottom: `calc(${spacing.md}px + env(safe-area-inset-bottom, 0px))`,
          display: 'flex',
          flexDirection: 'column',
          gap: spacing.xs,
          backgroundColor: colors.canvasDeep,
          borderTop: `1px solid ${colors.hairline}`,
          flexShrink: 0,
        }}
      >
        <Button
          label={
            savedOn
              ? changedFieldsCount > 0
                ? `Save ${changedFieldsCount} ${changedFieldsCount === 1 ? 'change' : 'changes'} · ${category.name}`
                : `Save · ${category.name}`
              : `Save ${category.name}`
          }
          loading={saveMeasurement.isPending}
          disabled={fields.length === 0}
          onPress={save}
        />
        <Button label="Save draft" variant="ghost" onPress={saveAsDraft} />
      </div>

      {chooser}

      {category ? (
        <BodyDiagram
          visible={diagramOpen}
          onClose={() => setDiagramOpen(false)}
          category={category}
          customerGender={customer.data?.gender}
          onSelect={(fieldId) => scrollToField(fieldId)}
        />
      ) : null}

      <ConfirmDialog
        visible={confirmClear}
        title="Clear these measurements?"
        message={`The ${category.name} numbers for this customer are removed. Other garments, and the garment itself, stay.`}
        confirmLabel="Clear measurements"
        destructive
        loading={removeMeasurement.isPending}
        onConfirm={clearCategory}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}
