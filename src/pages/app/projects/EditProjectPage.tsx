import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { PaywallNotice } from '@/components/ui/PaywallNotice';
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton';
import { StatusPill } from '@/components/ui/StatusPill';
import { useToast } from '@/components/ui/Toast';
import { repositoryErrorCopy, toRepositoryError } from '@/data';
import { useLiveCategories } from '@/features/categories/queries';
import { useCustomer } from '@/features/customers/queries';
import { RecordPaymentSheet } from '@/features/finance/RecordPaymentSheet';
import { useFinanceEntries } from '@/features/finance/queries';
import { projectPaymentSummary } from '@/features/finance/summary';
import { ProjectForm } from '@/features/projects/ProjectForm';
import { useProject, useUpdateProject } from '@/features/projects/queries';
import { toProjectFormValues } from '@/features/projects/validation';
import { useReadOnly } from '@/features/subscription/queries';
import { formatNaira } from '@/lib/date';
import { goBack } from '@/lib/navigation';
import { colors, layout, radius, spacing } from '@/theme';

/**
 * Edit a job. The customer cannot change, and status transitions stay on the detail screen.
 */
export function EditProjectPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();

  const project = useProject(id);
  const customer = useCustomer(project.data?.customerId);
  const categories = useLiveCategories();
  const financeEntries = useFinanceEntries();
  const garment = categories.data?.find((row) => row.id === project.data?.categoryId);
  const update = useUpdateProject(id ?? '');
  const readOnly = useReadOnly();
  const [paymentOpen, setPaymentOpen] = useState(false);

  if (readOnly) return <PaywallNotice backTo={`/projects/${id ?? ''}`} />;

  if (project.isLoading) {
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

  if (!project.data) {
    return (
      <Screen contentStyle={{ paddingTop: spacing.xl, gap: spacing.lg }}>
        <EmptyState
          tone="error"
          title="Project unavailable"
          description={repositoryErrorCopy[toRepositoryError(project.error).code]}
          actionLabel="Go back"
          onAction={() => goBack(navigate, `/projects/${id}`)}
        />
      </Screen>
    );
  }

  const allEntries = financeEntries.data ?? [];
  const paymentSummary = projectPaymentSummary(project.data, allEntries);
  const jobPayments = allEntries.filter(
    (entry) => entry.type === 'income' && entry.source === 'job_payment' && entry.projectId === project.data!.id,
  );

  return (
    <>
      <ProjectForm
        title="Edit job"
        subtitle={`${customer.data?.fullName ?? 'Customer'} · status stays ${project.data.status.replace('_', ' ')}`}
        submitLabel="Save changes"
        initialValues={toProjectFormValues(project.data)}
        showDepositField={false}
        busy={update.isPending}
        onClose={() => goBack(navigate, `/projects/${id}`)}
        paymentSection={
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: spacing.sm,
              paddingTop: spacing.xs,
              borderTop: `1px solid ${colors.hairline}`,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <AppText variant="caption" color={colors.inkMuted}>
                  Paid so far · {jobPayments.length} {jobPayments.length === 1 ? 'payment' : 'payments'}
                </AppText>
                <AppText variant="label" weight="bold" tabular color={colors.primary}>
                  {formatNaira(paymentSummary.paid)}
                  {paymentSummary.charged > 0
                    ? paymentSummary.balance === 0
                      ? ' · Paid in full'
                      : ` · Bal ${formatNaira(paymentSummary.balance)}`
                    : ''}
                </AppText>
              </div>
              <button
                type="button"
                onClick={() => setPaymentOpen(true)}
                style={{
                  minHeight: layout.touchTarget,
                  paddingLeft: spacing.md,
                  paddingRight: spacing.md,
                  borderRadius: radius.md,
                  border: `1px solid ${colors.primary}`,
                  backgroundColor: colors.primaryTint,
                  cursor: 'pointer',
                  flexShrink: 0,
                  whiteSpace: 'nowrap',
                }}
              >
                <AppText variant="caption" weight="semiBold" color={colors.primaryDeep}>
                  Record part payment
                </AppText>
              </button>
            </div>
          </div>
        }
        aboveFields={
          <Card
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.md,
              paddingTop: spacing.md,
              paddingBottom: spacing.md,
            }}
          >
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
              <AppText variant="caption" color={colors.inkMuted}>
                {customer.data?.fullName ?? 'Customer'}
              </AppText>
              <AppText variant="label" weight="semiBold">
                {garment ? `${garment.name} · ${garment.fields.length} fields` : 'No garment linked'}
              </AppText>
            </div>
            <StatusPill status={project.data.status} />
          </Card>
        }
        onSubmit={(values) => {
          update.mutate(
            {
              name: values.name,
              orderReceivedAt: values.orderReceivedAt,
              proposedStartAt: values.proposedStartAt || undefined,
              expectedDeliveryAt: values.expectedDeliveryAt,
              quantity: values.parsedQuantity,
              unitPrice: values.parsedUnitPrice,
              amountCharged: values.parsedAmountCharged,
              assignedStaffId: values.assignedStaffId?.trim() || undefined,
              assignedStaffName: values.assignedStaffId?.trim() ? values.assignedStaffName?.trim() || undefined : undefined,
              description: values.description || undefined,
              instructions: values.instructions || undefined,
              notes: values.notes || undefined,
            },
            {
              onSuccess: () => {
                toast.show({ message: 'Job updated', tone: 'success' });
                goBack(navigate, `/projects/${id}`);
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
        }}
      >
        <Card style={{ gap: spacing.xxs }} tone="muted">
          <AppText variant="caption" color={colors.inkMuted}>
            To retire a job, mark it delivered and then archive it on the project screen — that keeps every status change
            in one place.
          </AppText>
        </Card>
      </ProjectForm>

      <RecordPaymentSheet
        visible={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        project={project.data}
        customerName={customer.data?.fullName ?? 'Customer'}
        paidSoFar={paymentSummary.paid}
        pastPayments={jobPayments}
      />
    </>
  );
}
