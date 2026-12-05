import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { goBack } from '@/lib/navigation';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton';
import { StatusPill } from '@/components/ui/StatusPill';
import { Wash } from '@/components/ui/Wash';
import { categoriesForGender, repositoryErrorCopy, toRepositoryError, type Category, type CategoryMeasurement } from '@/data';
import { useLiveCategories } from '@/features/categories/queries';
import { useCustomer, useCustomerProjects } from '@/features/customers/queries';
import { CategoryChooser } from '@/features/measurements/CategoryChooser';
import { ShareMeasurementsSheet } from '@/features/measurements/ShareMeasurementsSheet';
import { useCustomerMeasurements } from '@/features/measurements/queries';
import { formatMonthDay, formatShortDate } from '@/lib/date';
import { formatPhoneDisplay, whatsappUrl } from '@/lib/phone';
import { pillStatus } from '@/lib/projectStatus';
import { colors, layout, radius, spacing } from '@/theme';

type Segment = 'measurements' | 'projects' | 'details';

/**
 * Screen 20 (§5): profile with contact actions and the Measurements / Job(Project) /
 * Details segments. **Measurements** is a list of garments since R2.2b: one row per
 * applicable category — "Taken · 9 fields · 3 Dec" or "Not taken" — tap to open it.
 */
export default function CustomerProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [segment, setSegment] = useState<Segment>('measurements');
  const [chooserOpen, setChooserOpen] = useState(false);

  const customer = useCustomer(id);
  const projects = useCustomerProjects(id);
  const measurements = useCustomerMeasurements(id);
  const categories = useLiveCategories();

  /** categoryId → the saved row, so the list can say "Taken · 9 fields · 3 Dec". */
  const takenByCategory = useMemo(() => {
    const map = new Map<string, CategoryMeasurement>();
    measurements.data?.forEach((row) => map.set(row.categoryId, row));
    return map;
  }, [measurements.data]);

  const [sharing, setSharing] = useState<{
    category: Category;
    measurement: CategoryMeasurement;
  } | null>(null);

  /** Garments this customer is offered: their own gender plus every unisex one. */
  const offered = useMemo(
    () => categoriesForGender(categories.data ?? [], customer.data?.gender),
    [categories.data, customer.data?.gender],
  );

  const whatsapp = customer.data?.whatsappE164 ?? customer.data?.phoneE164;
  const error = customer.isError ? repositoryErrorCopy[toRepositoryError(customer.error).code] : null;

  function openWhatsApp() {
    const url = whatsappUrl(whatsapp, `Hello ${customer.data?.fullName.split(' ')[0] ?? ''}!`);
    if (url) void Linking.openURL(url);
  }

  function call() {
    const phone = customer.data?.phoneE164;
    if (phone) void Linking.openURL(`tel:${phone}`);
  }

  /** Chooser → entry form for that garment. */
  function measure(categoryId: string) {
    setChooserOpen(false);
    router.push(`/customers/${id}/measurements/new?category=${categoryId}` as never);
  }

  return (
    <View style={styles.page}>
      <Stack.Screen options={{ animation: 'slide_from_right' }} />
      <Wash variant="screen" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.md, paddingBottom: spacing.xxl + layout.tabBarHeight + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to customers"
            onPress={() => goBack(router, "/customers")}
            hitSlop={10}
            style={styles.back}
          >
            <AppText variant="label" weight="semiBold" color={colors.primary}>
              ← Customers
            </AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Edit ${customer.data?.fullName ?? 'customer'}`}
            onPress={() => router.push(`/customers/${id}/edit` as never)}
            hitSlop={10}
            style={styles.back}
          >
            <AppText variant="label" weight="semiBold" color={colors.primary}>
              Edit
            </AppText>
          </Pressable>
        </View>

        {customer.isLoading ? (
          <View style={styles.loading}>
            <Skeleton width={96} height={96} round={radius.full} />
            <SkeletonText lines={2} />
          </View>
        ) : error || !customer.data ? (
          <EmptyState
            tone="error"
            title="Customer unavailable"
            description={error ?? repositoryErrorCopy.not_found}
            actionLabel="Try again"
            onAction={() => void customer.refetch()}
          />
        ) : (
          <>
            <View style={styles.identity}>
              <Avatar name={customer.data.fullName} uri={customer.data.photoUrl} size="xl" />
              <View style={styles.identityCopy}>
                <AppText variant="h1" numberOfLines={2}>
                  {customer.data.fullName}
                </AppText>
                <AppText variant="body" color={colors.inkMuted}>
                  {formatPhoneDisplay(customer.data.phoneE164)}
                </AppText>
              </View>
            </View>

            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`WhatsApp ${customer.data.fullName}`}
                onPress={openWhatsApp}
                style={[styles.action, styles.actionPrimary]}
              >
                <AppText variant="label" weight="semiBold" color={colors.white}>
                  WhatsApp
                </AppText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Call ${customer.data.fullName}`}
                onPress={call}
                style={[styles.action, styles.actionSecondary]}
              >
                <AppText variant="label" weight="semiBold" color={colors.ink}>
                  Call
                </AppText>
              </Pressable>
            </View>

            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`New Job (Project) for ${customer.data.fullName}`}
                onPress={() => router.push(`/customers/${id}/projects/new` as never)}
                style={[styles.action, styles.actionSecondary]}
              >
                <AppText variant="label" weight="semiBold" color={colors.ink} numberOfLines={1}>
                  New Job (Project)
                </AppText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Take measurements for ${customer.data.fullName}`}
                onPress={() => router.push(`/customers/${id}/measurements/new` as never)}
                style={[styles.action, styles.actionSecondary]}
              >
                <AppText variant="label" weight="semiBold" color={colors.ink}>
                  Measure
                </AppText>
              </Pressable>
            </View>

            <SegmentedTabs
              accessibilityLabel="Customer sections"
              value={segment}
              onChange={setSegment}
              options={[
                { value: 'measurements', label: 'Measurements', count: takenByCategory.size },
                { value: 'projects', label: 'Job(Project)', count: projects.data?.length },
                { value: 'details', label: 'Details' },
              ]}
            />

            {segment === 'measurements' ? (
              categories.isLoading || measurements.isLoading ? (
                <Card>
                  <SkeletonText lines={4} />
                </Card>
              ) : offered.length === 0 ? (
                <EmptyState
                  title="No garments yet"
                  description="The catalogue is empty — add a garment under Settings → Categories."
                />
              ) : (
                <View style={styles.section}>
                  <Button label="Measure a garment" onPress={() => setChooserOpen(true)} />
                  {offered.map((category) => {
                    const taken = takenByCategory.get(category.id);
                    const fieldCount = taken
                      ? Object.values(taken.data).filter((value) => value !== null && value !== '').length
                      : 0;
                    return (
                      <Card
                        key={category.id}
                        style={styles.garmentRow}
                        onPress={() => measure(category.id)}
                        accessibilityLabel={`${category.name}, ${
                          taken ? `taken ${formatShortDate(taken.updatedAt)}` : 'not taken'
                        }. Open`}
                      >
                        <View style={styles.garmentCopy}>
                          <AppText variant="label">{category.name}</AppText>
                          <AppText variant="caption" color={colors.inkMuted}>
                            {taken
                              ? `Taken · ${fieldCount} ${fieldCount === 1 ? 'field' : 'fields'} · ${formatShortDate(taken.updatedAt)}`
                              : category.fields.length === 0
                                ? 'Not taken · no fields yet'
                                : `Not taken · ${category.fields.length} fields`}
                          </AppText>
                        </View>
                        {taken ? (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Share ${category.name} on WhatsApp`}
                            onPress={() => setSharing({ category, measurement: taken })}
                            hitSlop={8}
                            style={styles.shareAction}
                          >
                            <AppText variant="caption" weight="semiBold" color={colors.whatsappDeep}>
                              Share
                            </AppText>
                          </Pressable>
                        ) : null}
                        <AppText variant="caption" weight="semiBold" color={colors.primary}>
                          {taken ? 'Open' : 'Measure'}
                        </AppText>
                      </Card>
                    );
                  })}
                </View>
              )
            ) : null}

            {segment === 'projects' ? (
              projects.isLoading ? (
                <Card>
                  <SkeletonText lines={2} />
                </Card>
              ) : (projects.data?.length ?? 0) === 0 ? (
                <EmptyState
                  title="No projects yet"
                  description="Jobs you create for this customer appear here with their status and delivery date."
                />
              ) : (
                <View style={styles.section}>
                  {projects.data?.map((project) => (
                    <Card
                      key={project.id}
                      style={styles.versionRow}
                      onPress={() => router.push(`/projects/${project.id}` as never)}
                      accessibilityLabel={`${project.name}, due ${formatShortDate(project.expectedDeliveryAt)}. View details`}
                    >
                      <View style={styles.versionCopy}>
                        <AppText variant="label">{project.name}</AppText>
                        <AppText variant="caption" color={colors.inkMuted}>
                          Due {formatShortDate(project.expectedDeliveryAt)}
                        </AppText>
                        <AppText variant="caption" weight="semiBold" color={colors.primary}>
                          View details
                        </AppText>
                      </View>
                      <StatusPill status={pillStatus(project)} />
                    </Card>
                  ))}
                </View>
              )
            ) : null}

            {segment === 'details' ? (
              <Card style={styles.section}>
                {[
                  ['Email', customer.data.email ?? '—'],
                  ['Birthday', customer.data.birthday ? formatMonthDay(customer.data.birthday) : '—'],
                  ['Anniversary', customer.data.anniversary ? formatMonthDay(customer.data.anniversary) : '—'],
                  ['Notes', customer.data.notes ?? '—'],
                ].map(([label, value]) => (
                  <View key={label} style={styles.detailRow}>
                    <AppText variant="caption" color={colors.inkMuted}>
                      {label}
                    </AppText>
                    <AppText variant="body">{value}</AppText>
                  </View>
                ))}
              </Card>
            ) : null}
          </>
        )}
      </ScrollView>

      <CategoryChooser
        visible={chooserOpen}
        onClose={() => setChooserOpen(false)}
        categories={categories.data ?? []}
        gender={customer.data?.gender}
        takenCategoryIds={[...takenByCategory.keys()]}
        onSelect={(category) => measure(category.id)}
      />

      <ShareMeasurementsSheet
        visible={sharing !== null}
        onClose={() => setSharing(null)}
        customerName={customer.data?.fullName ?? 'Customer'}
        category={sharing?.category ?? null}
        measurement={sharing?.measurement ?? null}
        defaultPhone={whatsapp ?? ''}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: layout.gutter, gap: spacing.lg },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { minHeight: layout.touchTarget, justifyContent: 'center', alignSelf: 'flex-start' },
  loading: { gap: spacing.lg, alignItems: 'center', paddingTop: spacing.xl },
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  identityCopy: { flex: 1, gap: spacing.xxs },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: {
    flex: 1,
    minHeight: layout.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },
  actionPrimary: { backgroundColor: colors.whatsappDeep },
  actionSecondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  section: { gap: spacing.sm },
  garmentRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  garmentCopy: { flex: 1, gap: 2 },
  shareAction: { minHeight: layout.touchTarget, justifyContent: 'center', paddingHorizontal: spacing.xs },
  currentCard: { gap: spacing.xxs },
  valueGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md, marginTop: spacing.sm },
  valueCell: { width: '50%', gap: 2, paddingRight: spacing.sm },
  versionRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  versionCopy: { flex: 1, gap: spacing.xxs },
  compareLink: { paddingTop: spacing.sm },
  detailRow: { gap: 2, paddingVertical: spacing.xs },
});
