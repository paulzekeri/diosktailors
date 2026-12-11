import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ReadOnlyBanner } from '@/components/ui/ReadOnlyBanner';
import { SettingsSection } from '@/components/ui/SettingsSection';
import { Sheet } from '@/components/ui/Sheet';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { UpgradePromptCard } from '@/components/ui/UpgradePromptCard';
import { repositoryErrorCopy, toRepositoryError } from '@/data';
import { useAuth } from '@/features/auth/AuthProvider';
import { useDeletedCustomers, usePurgeCustomer } from '@/features/customers/queries';
import { staffRoleCanAccessSettingsArea } from '@/features/plans/entitlements';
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

export function DangerZonePage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { session, signOut } = useAuth();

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
    navigate('/', { replace: true });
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

  if (!staffRoleCanAccessSettingsArea('danger', session?.staffRole)) {
    return (
      <UpgradePromptCard
        roleRestricted
        title="Owner access required"
        description="Only the studio owner can purge deleted records or schedule studio account deletion."
        backTo="/settings"
        backLabel="← Settings"
      />
    );
  }

  return (
    <div style={{ position: 'relative', flex: 1, height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Screen contentStyle={{ paddingTop: spacing.md, gap: spacing.lg }} bottomPadding={spacing.xxl}>
        <button
          type="button"
          aria-label="Back to settings"
          onClick={() => goBack(navigate, '/settings')}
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
          <AppText variant="label" weight="semiBold" color={colors.primary}>
            ← Settings
          </AppText>
        </button>

        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
          <AppText variant="h1">Danger zone</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            These actions affect access or delete data. Each one asks first.
          </AppText>
        </div>

        {readOnly ? (
          <ReadOnlyBanner
            onRenew={() => navigate('/settings/subscription')}
            message="Renew to sign out everywhere or delete data. Your records stay readable until then."
          />
        ) : null}

        <Card style={{ gap: spacing.xs }}>
          <AppText variant="label">Sign out everywhere</AppText>
          <AppText variant="caption" color={colors.inkMuted}>
            Ends every session for this account. In this preview build there is one device, so you are signed out
            here.
          </AppText>
          <div style={{ alignItems: 'flex-start', paddingTop: spacing.xs }}>
            <Button
              label="Sign out everywhere"
              variant="secondary"
              fullWidth={false}
              onPress={() => setConfirm('signout')}
            />
          </div>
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

        <Card
          style={{
            gap: spacing.sm,
            borderColor: colors.dangerSoft,
            backgroundColor: colors.dangerSoft,
          }}
        >
          <AppText variant="label" color={colors.danger}>
            Delete my account
          </AppText>
          {scheduledFor ? (
            <>
              <AppText variant="body">{`Deletion is scheduled for ${formatLongDate(scheduledFor)}.`}</AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                Sign in again before that date to cancel, or cancel now. Nothing is removed until the purge runs.
              </AppText>
              <div style={{ alignItems: 'flex-start', paddingTop: spacing.xs }}>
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
              </div>
            </>
          ) : (
            <>
              <AppText variant="caption" color={colors.inkMuted}>
                Schedules the account and all records for deletion in 30 days. You can cancel before then.
              </AppText>
              <div style={{ alignItems: 'flex-start', paddingTop: spacing.xs }}>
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
              </div>
            </>
          )}
        </Card>
      </Screen>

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
            <button
              type="button"
              aria-label="Cancel"
              onClick={() => setDeleteSheet(false)}
              style={{
                minHeight: layout.touchTarget,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '100%',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <AppText variant="label" color={colors.inkMuted} center>
                Cancel
              </AppText>
            </button>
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
    </div>
  );
}
