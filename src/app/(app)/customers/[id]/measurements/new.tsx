import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { goBack } from '@/lib/navigation';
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
import { CategoryChooser } from '@/features/measurements/CategoryChooser';
import { BodyDiagram } from '@/features/measurements/BodyDiagram';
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
import { formatMeasurementValue } from '@/lib/units';
import { colors, layout, radius, spacing } from '@/theme';

/** Who a garment is for, in the tailor's words rather than the database's. */
const GENDER_COPY: Record<CategoryGender, string> = {
  male: 'men',
  female: 'women',
  unisex: 'every customer',
};

/**
 * Screen 23 — the hero screen (§4.6), rewritten by R2.2b. One garment per visit: the
 * header names it, the fields are that garment's, and **Save is an upsert** — coming
 * back edits the same row instead of adding a version. Opened without `?category=`
 * (a deep link or a refresh) the chooser comes first, so there is no dead end.
 */
export default function NewMeasurementScreen() {
  const { id: customerId, category: categoryParam } = useLocalSearchParams<{
    id: string;
    category?: string;
  }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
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

  const scrollRef = useRef<ScrollViewInstance>(null);
  const sectionOffsets = useRef<Record<string, number>>({});
  /** Which garment this form has already hydrated for — a new garment re-hydrates. */
  const initialisedFor = useRef<string | null>(null);

  /** Archived fields leave the form; their stored numbers stay in the row. */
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

  // Restore this garment's draft once, as soon as the saved row is known.
  useEffect(() => {
    if (!customerId || !category?.id || categories.isLoading || saved.isLoading) return;
    if (initialisedFor.current === category.id) return;
    initialisedFor.current = category.id;
    setLoaded(false);
    setRestored(false);

    void (async () => {
      const stored = await loadDraft(customerId, category.id);
      if (stored) {
        setDraft(stored.values);
        setUnit(stored.unit);
        setRestored(true);
      } else {
        setDraft({});
        if (saved.data) setUnit(saved.data.unit);
      }
      setLoaded(true);
    })();
  }, [customerId, category?.id, categories.isLoading, saved.isLoading, saved.data]);

  // Autosave the draft 600 ms after the last keystroke (§4.6: drafts persist locally).
  useEffect(() => {
    if (!loaded || !customerId || !category?.id) return;
    const timer = setTimeout(() => void saveDraft(customerId, category.id, draft, unit), 600);
    return () => clearTimeout(timer);
  }, [draft, unit, customerId, category?.id, loaded]);

  const validation = useMemo(() => validateMeasurement(fields, draft, unit), [fields, draft, unit]);
  const progress = useMemo(
    () => measurementProgress(fields, validation.values),
    [fields, validation.values],
  );

  /** categoryId → taken, for the chooser and the "already taken" hint. */
  const takenCategoryIds = useMemo(
    () => [...new Set(savedRows.data?.map((row) => row.categoryId) ?? [])],
    [savedRows.data],
  );

  /** "Taken 3 Dec" — a date reads better than a version number ever did. */
  const savedOn = saved.data ? formatShortDate(saved.data.updatedAt) : null;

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

  /** The toggle re-expresses what is already typed instead of discarding it. */
  function changeUnit(next: Unit) {
    if (next === unit) return;
    setDraft((previous) => convertDraft(previous, unit, next));
    setUnit(next);
    setErrors({});
  }

  function scrollToFirstInvalid() {
    const first = fields.find(
      (field) =>
        Boolean(validation.errors[field.id]) ||
        (field.required && validation.values[field.id] === null),
    );
    const y = first ? sectionOffsets.current[first.group] : undefined;
    if (typeof y === 'number') {
      scrollRef.current?.scrollTo({ y: Math.max(0, y - spacing.lg), animated: true });
    }
  }

  function save() {
    if (!customerId || !category) return;

    if (!validation.valid) {
      setErrors(validation.errors);
      toast.show({
        message:
          validation.requiredMissing > 0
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
          goBack(router, `/customers/${customerId}`);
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
        if (!categoryParam) goBack(router, `/customers/${customerId ?? ''}`);
      }}
      categories={categories.data ?? []}
      gender={customer.data?.gender}
      takenCategoryIds={takenCategoryIds}
      onSelect={(picked) => {
        setChooserOpen(false);
        if (picked.id === categoryParam) return;
        router.replace(`/customers/${customerId}/measurements/new?category=${picked.id}` as never);
      }}
    />
  );

  if (!category) {
    return (
      <View style={styles.page}>
        <Stack.Screen options={{ presentation: 'modal' }} />
        {categories.isLoading ? (
          <View style={[styles.content, { paddingTop: insets.top + spacing.md }]}>
            <Skeleton height={44} />
            <Skeleton height={44} />
          </View>
        ) : (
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
        )}
        {chooser}
      </View>
    );
  }

  return (
    <View style={styles.page}>
      <Stack.Screen options={{ animation: 'slide_from_right' }} />
      <Wash variant="screen" />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.md }]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.topBar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back"
              onPress={() => goBack(router, `/customers/${customerId}`)}
              hitSlop={10}
              style={styles.back}
            >
              <AppText variant="label" weight="semiBold" color={colors.primary}>
                ← Back
              </AppText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Change garment"
              onPress={() => setChooserOpen(true)}
              hitSlop={10}
              style={styles.back}
            >
              <AppText variant="label" weight="semiBold" color={colors.primary}>
                Change garment
              </AppText>
            </Pressable>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Where to measure — open the body diagram"
            onPress={() => setDiagramOpen(true)}
            hitSlop={8}
            style={styles.diagramLink}
          >
            <AppText variant="caption" weight="semiBold" color={colors.primary}>
              Where to measure →
            </AppText>
          </Pressable>

          <View style={styles.identity}>
            <Avatar name={customer.data?.fullName ?? 'Customer'} uri={customer.data?.photoUrl} size="md" />
            <View style={styles.identityCopy}>
              <AppText variant="h2" numberOfLines={1}>
                {category.name}
              </AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                {customer.data?.fullName ?? 'Customer'} · {GENDER_COPY[category.gender]} ·{' '}
                {savedOn ? `taken ${savedOn}` : 'not taken yet'}
              </AppText>
            </View>
          </View>

          {fields.length === 0 ? (
            <EmptyState
              title="No fields on this garment"
              description="Add the fields you measure under Settings → Categories, or measure this customer on Custom / Other."
              actionLabel="Go back"
              onAction={() => goBack(router, `/customers/${customerId}`)}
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

              <View style={styles.progress}>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${Math.round(progress.ratio * 100)}%` }]} />
                </View>
                <AppText variant="caption" color={colors.inkMuted}>
                  {progress.filled} of {progress.total} filled
                </AppText>
              </View>

              {restored ? (
                <AppText variant="caption" color={colors.info} accessibilityLiveRegion="polite">
                  Draft restored from this device · saving clears it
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
                <View
                  key={section.group}
                  style={styles.section}
                  onLayout={(event) => {
                    sectionOffsets.current[section.group] = event.nativeEvent.layout.y;
                  }}
                >
                  <AppText variant="h3">{section.label}</AppText>
                  {section.fields.map((field) => {
                    const ghost = ghostValues[field.id];
                    return (
                      <MeasurementInput
                        key={field.id}
                        label={field.label}
                        value={draft[field.id] ?? ''}
                        onChangeText={(text) => setField(field.id, text)}
                        unit={unit}
                        ghost={typeof ghost === 'number' ? ghost : undefined}
                        onUseGhost={() => useGhost(field.id, ghost as number)}
                        error={errors[field.id]}
                      />
                    );
                  })}
                </View>
              ))}

              {savedOn ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Clear the ${category.name} measurements`}
                  onPress={() => setConfirmClear(true)}
                  hitSlop={8}
                  style={styles.clearRow}
                >
                  <AppText variant="caption" color={colors.danger}>
                    Clear this garment&apos;s measurements
                  </AppText>
                </Pressable>
              ) : null}
            </>
          )}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
          <Button
            label={savedOn ? `Save · ${category.name}` : `Save ${category.name}`}
            loading={saveMeasurement.isPending}
            disabled={fields.length === 0}
            onPress={save}
          />
          <Button label="Save draft" variant="ghost" onPress={saveAsDraft} />
        </View>
      </KeyboardAvoidingView>

      {chooser}

      {category ? (
        <BodyDiagram
          visible={diagramOpen}
          onClose={() => setDiagramOpen(false)}
          category={category}
          onSelect={(fieldId) => {
            const field = fields.find((entry) => entry.id === fieldId);
            const y = field ? sectionOffsets.current[field.group] : undefined;
            if (typeof y === 'number') {
              scrollRef.current?.scrollTo({ y: Math.max(0, y - spacing.lg), animated: true });
            }
          }}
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
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  flex: { flex: 1 },
  content: { paddingHorizontal: layout.gutter, paddingBottom: spacing.xxl, gap: spacing.lg },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { minHeight: layout.touchTarget, justifyContent: 'center' },
  diagramLink: { minHeight: layout.touchTarget, justifyContent: 'center', alignSelf: 'flex-start' },
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  identityCopy: { flex: 1, gap: spacing.xxs },
  progress: { gap: spacing.xs },
  progressTrack: {
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: radius.full, backgroundColor: colors.primary },
  section: { gap: spacing.md },
  clearRow: { minHeight: layout.touchTarget, justifyContent: 'center' },
  footer: {
    paddingHorizontal: layout.gutter,
    paddingTop: spacing.md,
    gap: spacing.xs,
    backgroundColor: colors.canvasDeep,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
});