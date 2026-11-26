import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ReadOnlyBanner } from '@/components/ui/ReadOnlyBanner';
import { SettingsSection } from '@/components/ui/SettingsSection';
import { Sheet } from '@/components/ui/Sheet';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { Wash } from '@/components/ui/Wash';
import { repositoryErrorCopy, toRepositoryError } from '@/data';
import { useAuth } from '@/features/auth/AuthProvider';
import { useDeletedCustomers, usePurgeCustomer } from '@/features/customers/queries';
import {
  useBusiness,
  useBusinessSettings,
  useCancelAccountDeletion,
  useRequestAccountDeletion,
} from '@/features/settings/queries';
import { useReadOnly } from '@/features/subscription/queries';
import { formatLongDate } from '@/lib/date';
import { goBack } from '@/lib/navigation';
import { trashExpiresOn } from '@/lib/trash';
import { colors, layout, spacing } from '@/theme';

type Confirm = 'signout' | 'purge';

/**
 * Screen 39 — sign out everywhere, purge the bin, delete the account.
 *
 * Every action is confirmed; deleting the account needs the business name typed
 * back. Deletion is **scheduled** (+30 days, cancelled by signing in), never
 * instant — the P15 purge job performs it. The mock records the request so the
 * state survives a reload.
 */
export default function DangerZoneScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { signOut } = useAuth();

  const readOnly = useReadOnly();
  const business = useBusiness();
  const settings = useBusinessSettings();
  const deleted = useDeletedCustomers();

  const purge = usePurgeCustomer();
  const requestDeletion = useRequestAccountDeletion();
  const cancelDeletion = useCancelAccountDeletion();

  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [deleteSheet, setDeleteSheet] = useState(false);
  const [typed, setTyped] = useState('');
  const [purging, setPurging] = useState(false);

  const businessName = business.data?.businessName ?? '';
  const deletedCount = deleted.data?.length ?? 0;
  const scheduledFor = settings.data?.deletionRequestedAt
    ? trashExpiresOn(settings.data.deletionRequestedAt)
    : null;
  const typedMatches = typed.trim() === businessName.trim() && businessName.trim().length > 0;

  function report(error: unknown) {
    toast.show({
      message: repositoryErrorCopy[toRepositoryError(error).code],
      tone: 'danger',
      duration: 6000,
    });
  }

  async function signOutEverywhere() {
    setConfirm(null);
    await signOut();
    router.replace('/');
  }

  async function purgeAll() {
    setConfirm(null);
    setPurging(true);
    try {
      for (const customer of deleted.data ?? []) {
        await purge.mutateAsync(customer.id);
      }
      toast.show({ message: `${deletedCount} deleted permanently`, tone: 'success' });
    } catch (error) {
      report(error);
    } finally {
      setPurging(false);
    }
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
          <AppText variant="h1">Danger zone</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            These actions affect access or delete data. Each one asks first.
          </AppText>
        </View>

        {readOnly ? (
          <ReadOnlyBanner
            onRenew={() => router.push('/settings/subscription' as never)}
            message="Renew to sign out everywhere or delete data. Your records stay readable until then."
          />
        ) : null}

        <Card style={styles.sessionCard}>
          <AppText variant="label">Sign out everywhere</AppText>
          <AppText variant="caption" color={colors.inkMuted}>
            Ends every session for this account. In this preview build there is one device, so you are signed out
            here.
          </AppText>
          <View style={styles.cardAction}>
            <Button
              label="Sign out everywhere"
              variant="secondary"
              fullWidth={false}
              onPress={() => setConfirm('signout')}
            />
          </View>
        </Card>

        <SettingsSection
          title="Deleted customers"
          rows={[
            {
              key: 'purge',
              label: deletedCount > 0 ? `Delete ${deletedCount} now` : 'Nothing to delete',
              hint:
                deletedCount > 0
                  ? 'Skips the 30-day recovery window. This cannot be undone.'
                  : 'The recently deleted bin is empty.',
              destructive: deletedCount > 0,
              disabled: deletedCount === 0 || readOnly || purging,
              onPress: () => setConfirm('purge'),
            },
          ]}
          footnote="Customers you delete normally stay recoverable for 30 days."
        />

        <Card style={[styles.accountCard, styles.dangerCard]}>
          <AppText variant="label" color={colors.danger}>
            Delete my account
          </AppText>
          {scheduledFor ? (
            <>
              <AppText variant="body">{`Deletion is scheduled for ${formatLongDate(scheduledFor)}.`}</AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                Sign in again before that date to cancel, or cancel now. Nothing is removed until the purge runs.
              </AppText>
              <View style={styles.cardAction}>
                <Button
                  label="Keep my account"
                  variant="secondary"
                  fullWidth={false}
                  loading={cancelDeletion.isPending}
                  onPress={() =>
                    cancelDeletion.mutate(undefined, {
                      onSuccess: () => toast.show({ message: 'Account deletion cancelled', tone: 'success' }),
                      onError: report,
                    })
                  }
                />
              </View>
            </>
          ) : (
            <>
              <AppText variant="caption" color={colors.inkMuted}>
                Schedules the account and all records for deletion in 30 days. You can cancel before then.
              </AppText>
              <View style={styles.cardAction}>
                <Button
                  label="Delete my account"
                  variant="danger"
                  fullWidth={false}
                  disabled={readOnly}
                  onPress={() => {
                    setTyped('');
                    setDeleteSheet(true);
                  }}
                />
              </View>
            </>
          )}
        </Card>
      </ScrollView>

      <ConfirmDialog
        visible={confirm === 'signout'}
        title="Sign out everywhere?"
        message="Every device signed in to this account will be signed out. Your data stays exactly as it is."
        confirmLabel="Sign out everywhere"
        onConfirm={() => void signOutEverywhere()}
        onCancel={() => setConfirm(null)}
      />

      <ConfirmDialog
        visible={confirm === 'purge'}
        title={`Delete ${deletedCount} permanently?`}
        message="Their measurements and jobs are removed too. This skips the 30-day window and cannot be undone."
        confirmLabel="Delete permanently"
        destructive
        loading={purging}
        onConfirm={() => void purgeAll()}
        onCancel={() => setConfirm(null)}
      />

      <Sheet
        visible={deleteSheet}
        onClose={() => setDeleteSheet(false)}
        title="Delete my account"
        subtitle="Type your business name to confirm. Deletion runs in 30 days and can be cancelled."
        dismissable={!requestDeletion.isPending}
        footer={
          <>
            <Button
              label="Schedule deletion"
              variant="danger"
              disabled={!typedMatches}
              loading={requestDeletion.isPending}
              onPress={() =>
                requestDeletion.mutate(undefined, {
                  onSuccess: (result) => {
                    setDeleteSheet(false);
                    toast.show({
                      message: `Account scheduled for deletion on ${formatLongDate(result.scheduledFor)}`,
                      duration: 6000,
                    });
                  },
                  onError: report,
                })
              }
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cancel"
              onPress={() => setDeleteSheet(false)}
              style={styles.sheetCancel}
            >
              <AppText variant="label" color={colors.inkMuted} center>
                Cancel
              </AppText>
            </Pressable>
          </>
        }
      >
        <TextField
          label="Business name"
          value={typed}
          onChangeText={setTyped}
          placeholder={businessName}
          autoCapitalize="words"
          helper="Spelling must match exactly."
          error={typed.length > 0 && !typedMatches ? 'That does not match your business name' : undefined}
        />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: layout.gutter, gap: spacing.lg },
  back: { minHeight: layout.touchTarget, justifyContent: 'center', alignSelf: 'flex-start' },
  header: { gap: spacing.xxs },
  sessionCard: { gap: spacing.xs },
  accountCard: { gap: spacing.sm },
  dangerCard: { borderColor: colors.dangerSoft, backgroundColor: colors.dangerSoft },
  cardAction: { alignItems: 'flex-start', paddingTop: spacing.xs },
  sheetCancel: { minHeight: layout.touchTarget, alignItems: 'center', justifyContent: 'center' },
});
