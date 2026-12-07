import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { PaywallNotice } from '@/components/ui/PaywallNotice';
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { repositoryErrorCopy, toRepositoryError } from '@/data';
import { CustomerForm } from '@/features/customers/CustomerForm';
import { useCustomer, useDeleteCustomer, useUpdateCustomer } from '@/features/customers/queries';
import { toFormValues, toNewCustomer } from '@/features/customers/validation';
import { useReadOnly } from '@/features/subscription/queries';
import { goBack } from '@/lib/navigation';
import { colors, radius, spacing } from '@/theme';

/**
 * Prefilled edit form. Delete is a soft delete behind a second,
 * explicit confirmation; measurements and projects are never touched.
 */
export function EditCustomerPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();

  const customer = useCustomer(id);
  const update = useUpdateCustomer(id ?? '');
  const remove = useDeleteCustomer();
  const [confirming, setConfirming] = useState(false);

  const initialValues = useMemo(() => (customer.data ? toFormValues(customer.data) : null), [customer.data]);
  const readOnly = useReadOnly();

  if (readOnly) return <PaywallNotice backTo={`/customers/${id ?? ''}`} />;

  if (customer.isLoading) {
    return (
      <Screen contentStyle={{ paddingTop: spacing.xl, gap: spacing.lg }}>
        <Skeleton width="60%" height={28} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md, marginTop: spacing.lg }}>
          <Skeleton height={52} />
          <Skeleton height={52} />
          <SkeletonText lines={2} />
        </div>
      </Screen>
    );
  }

  if (!customer.data || !initialValues) {
    return (
      <Screen contentStyle={{ paddingTop: spacing.xl, gap: spacing.lg }}>
        <EmptyState
          tone="error"
          title="Customer unavailable"
          description={repositoryErrorCopy[toRepositoryError(customer.error).code]}
          actionLabel="Go back"
          onAction={() => goBack(navigate, `/customers/${id}`)}
        />
      </Screen>
    );
  }

  const firstName = customer.data.fullName.split(' ')[0];

  return (
    <>
      <CustomerForm
        title="Edit customer"
        subtitle="Changes update the profile only — measurement history is never touched."
        submitLabel="Save changes"
        initialValues={initialValues}
        busy={update.isPending}
        excludeCustomerId={customer.data.id}
        onClose={() => goBack(navigate, `/customers/${id}`)}
        onSubmit={(values) => {
          update.mutate(toNewCustomer(values), {
            onSuccess: () => {
              toast.show({ message: 'Customer updated', tone: 'success' });
              goBack(navigate, `/customers/${id}`);
            },
            onError: (error) => {
              toast.show({
                message: repositoryErrorCopy[toRepositoryError(error).code],
                tone: 'danger',
                duration: 6000,
              });
            },
          });
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: spacing.sm,
            padding: spacing.lg,
            marginTop: spacing.md,
            borderRadius: radius.lg,
            border: `1px solid ${colors.dangerSoft}`,
            backgroundColor: colors.dangerSoft,
          }}
        >
          <AppText variant="label" color={colors.danger}>
            Delete this customer
          </AppText>
          <AppText variant="caption" color={colors.inkMuted}>
            {firstName} disappears from your list and new jobs. Measurements and projects are kept, and you can restore
            them from Recently deleted.
          </AppText>
          <Button label="Delete customer" variant="danger" onPress={() => setConfirming(true)} />
        </div>
      </CustomerForm>

      <ConfirmDialog
        visible={confirming}
        title={`Delete ${customer.data.fullName}?`}
        message="The customer leaves your list. Their measurements and projects are kept — restore them any time from Recently deleted."
        confirmLabel="Delete customer"
        destructive
        loading={remove.isPending}
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          if (!id) return;
          remove.mutate(id, {
            onSuccess: () => {
              setConfirming(false);
              toast.show({ message: `${firstName} moved to Recently deleted`, tone: 'success' });
              navigate('/customers', { replace: true });
            },
            onError: (error) => {
              setConfirming(false);
              toast.show({
                message: repositoryErrorCopy[toRepositoryError(error).code],
                tone: 'danger',
                duration: 6000,
              });
            },
          });
        }}
      />
    </>
  );
}
