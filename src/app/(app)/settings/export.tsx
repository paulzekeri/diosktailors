import { Stack, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { SettingsSection } from '@/components/ui/SettingsSection';
import { Sheet } from '@/components/ui/Sheet';
import { SkeletonList } from '@/components/ui/Skeleton';
import { Wash } from '@/components/ui/Wash';
import { useCustomers } from '@/features/customers/queries';
import { useProjects } from '@/features/projects/queries';
import { useBusiness } from '@/features/settings/queries';
import { goBack } from '@/lib/navigation';
import { colors, layout, radius, spacing } from '@/theme';

type Scope = 'all' | 'customer';
type Format = 'csv' | 'json';
type Phase = 'idle' | 'preparing' | 'ready';

const SCOPES: ReadonlyArray<{ value: Scope; label: string }> = [
  { value: 'all', label: 'Everything' },
  { value: 'customer', label: 'One customer' },
];

const FORMATS: ReadonlyArray<{ value: Format; label: string }> = [
  { value: 'csv', label: 'CSV' },
  { value: 'json', label: 'JSON' },
];

/**
 * Screen 38 — export request with its mock states.
 *
 * The link is emailed rather than downloaded, because that is what the Phase 15
 * Edge Function does (zip + signed URL). Nothing here pretends to produce a file
 * in the preview build: the ready state says exactly what was sent and where.
 */
export default function ExportScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const business = useBusiness();
  const customers = useCustomers('');
  const projects = useProjects('all');

  const [scope, setScope] = useState<Scope>('all');
  const [customerId, setCustomerId] = useState<string | undefined>(undefined);
  const [format, setFormat] = useState<Format>('csv');
  const [phase, setPhase] = useState<Phase>('idle');
  const [picker, setPicker] = useState(false);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const email = business.data?.email;
  const selectedCustomer = customers.data?.find((customer) => customer.id === customerId);
  const customerCount = customers.data?.length ?? 0;
  const projectCount = projects.data?.length ?? 0;
  const ready = phase === 'ready';

  const summary =
    scope === 'all'
      ? `${customerCount} customers · ${projectCount} projects`
      : selectedCustomer
        ? `${selectedCustomer.fullName} · measurements, projects and details`
        : 'Choose a customer';

  function prepare() {
    if (!email) return;
    setPhase('preparing');
    timer.current = setTimeout(() => setPhase('ready'), 900);
  }

  return (
    <View style={styles.page}>
      <Stack.Screen options={{ animation: 'slide_from_right' }} />
      <Wash variant="screen" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.md, paddingBottom: spacing.xxl + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to settings"
          onPress={() => goBack(router, '/settings')}
          hitSlop={10}
          style={styles.back}
        >
          <AppText variant="label" weight="semiBold" color={colors.primary}>
            ← Settings
          </AppText>
        </Pressable>

        <View style={styles.header}>
          <AppText variant="h1">Export my data</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            Your records belong to you. We prepare a file link and email it to you.
          </AppText>
        </View>

        {business.isLoading ? (
          <SkeletonList rows={2} />
        ) : (
          <>
            <View style={styles.block}>
              <AppText variant="micro" color={colors.inkSubtle}>
                What to include
              </AppText>
              <SegmentedTabs
                accessibilityLabel="Export scope"
                value={scope}
                onChange={(next) => {
                  setScope(next);
                  setPhase('idle');
                }}
                options={SCOPES}
              />
            </View>

            {scope === 'customer' ? (
              <SettingsSection
                rows={[
                  {
                    key: 'customer',
                    label: selectedCustomer?.fullName ?? 'Choose a customer',
                    value: selectedCustomer ? 'Change' : undefined,
                    onPress: () => setPicker(true),
                  },
                ]}
              />
            ) : null}

            <View style={styles.block}>
              <AppText variant="micro" color={colors.inkSubtle}>
                Format
              </AppText>
              <SegmentedTabs
                accessibilityLabel="Export format"
                value={format}
                onChange={(next) => {
                  setFormat(next);
                  setPhase('idle');
                }}
                options={FORMATS}
              />
              <AppText variant="caption" color={colors.inkSubtle}>
                {format === 'csv'
                  ? 'CSV opens in Excel and Google Sheets — one row per customer and per job.'
                  : 'JSON keeps every field and version, for moving to another system.'}
              </AppText>
            </View>

            <Card tone="muted" style={styles.summaryCard}>
              <AppText variant="micro" color={colors.inkSubtle}>
                This export
              </AppText>
              <AppText variant="body">{summary}</AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                Delivered to {email ?? 'no email on file'} · link stays valid for 24 hours
              </AppText>
            </Card>

            {!email ? (
              <Card style={styles.warningCard}>
                <AppText variant="label">Add an email first</AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  The export link is emailed. Add an address to your business profile, then come back.
                </AppText>
                <View style={styles.warningAction}>
                  <Button
                    label="Open business profile"
                    variant="secondary"
                    fullWidth={false}
                    onPress={() => router.push('/settings/business' as never)}
                  />
                </View>
              </Card>
            ) : ready ? (
              <Card tone="brand" style={styles.readyCard}>
                <AppText variant="micro" color={colors.primary}>
                  Ready
                </AppText>
                <AppText variant="h3">{`Sent to ${email}`}</AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  {summary} · {format.toUpperCase()} · expires in 24 hours. Check spam if it has not arrived in a
                  few minutes.
                </AppText>
                <View style={styles.readyAction}>
                  <Button
                    label="Prepare another export"
                    variant="secondary"
                    fullWidth={false}
                    onPress={() => setPhase('idle')}
                  />
                </View>
              </Card>
            ) : (
              <Button
                label={phase === 'preparing' ? 'Preparing your export…' : 'Email me the link'}
                onPress={prepare}
                loading={phase === 'preparing'}
                disabled={scope === 'customer' && !selectedCustomer}
              />
            )}

            <AppText variant="caption" color={colors.inkSubtle}>
              Preview build: the request is simulated. Phase 15 adds the Edge Function that builds the zip, the
              signed link and the 30-day purge job.
            </AppText>
          </>
        )}
      </ScrollView>

      <Sheet
        visible={picker}
        onClose={() => setPicker(false)}
        title="Choose a customer"
        subtitle="Their measurements, jobs and details are included."
        footer={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={() => setPicker(false)}
            style={styles.sheetClose}
          >
            <AppText variant="label" color={colors.inkMuted} center>
              Close
            </AppText>
          </Pressable>
        }
      >
        <View style={styles.pickerList}>
          {(customers.data ?? []).map((customer) => {
            const active = customer.id === customerId;
            return (
              <Pressable
                key={customer.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                accessibilityLabel={customer.fullName}
                onPress={() => {
                  setCustomerId(customer.id);
                  setPhase('idle');
                  setPicker(false);
                }}
                style={[styles.pickerRow, active && styles.pickerRowActive]}
              >
                <AppText variant="body" weight={active ? 'semiBold' : 'regular'}>
                  {customer.fullName}
                </AppText>
                {active ? (
                  <AppText variant="caption" weight="semiBold" color={colors.primary}>
                    Selected
                  </AppText>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: layout.gutter, gap: spacing.lg },
  back: { minHeight: layout.touchTarget, justifyContent: 'center', alignSelf: 'flex-start' },
  header: { gap: spacing.xxs },
  block: { gap: spacing.sm },
  summaryCard: { gap: spacing.xs },
  warningCard: { gap: spacing.xs },
  warningAction: { alignItems: 'flex-start', paddingTop: spacing.sm },
  readyCard: { gap: spacing.xs },
  readyAction: { alignItems: 'flex-start', paddingTop: spacing.sm },
  pickerList: { gap: spacing.xs },
  pickerRow: {
    minHeight: layout.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceMuted,
  },
  pickerRowActive: { backgroundColor: colors.primaryTint },
  sheetClose: { minHeight: layout.touchTarget, alignItems: 'center', justifyContent: 'center' },
});
