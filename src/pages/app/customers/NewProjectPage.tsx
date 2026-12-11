import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { PaywallNotice } from '@/components/ui/PaywallNotice';
import { useToast } from '@/components/ui/Toast';
import { repositoryErrorCopy, toRepositoryError } from '@/data';
import { useLiveCategories } from '@/features/categories/queries';
import { useCustomer } from '@/features/customers/queries';
import { useCustomerMeasurements } from '@/features/measurements/queries';
import { ProjectForm } from '@/features/projects/ProjectForm';
import { useCreateProject } from '@/features/projects/queries';
import { EMPTY_PROJECT_FORM, toNewProject } from '@/features/projects/validation';
import { useReadOnly } from '@/features/subscription/queries';
import { addDaysISO, formatLongDate, formatShortDate, todayISO } from '@/lib/date';
import { goBack } from '@/lib/navigation';
import { colors, layout, radius, spacing } from '@/theme';

/**
 * New job for a customer. Defaults to `pending` and two weeks out,
 * and links the customer's most recently measured garment by default.
 */
export function NewProjectPage() {
  const { id: customerId } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const customer = useCustomer(customerId);
  const measurements = useCustomerMeasurements(customerId);
  const categories = useLiveCategories();
  const create = useCreateProject();
  const readOnly = useReadOnly();
  const [linkGarment, setLinkGarment] = useState(true);

  const primary = measurements.data?.[0];
  const primaryCategory = categories.data?.find((row) => row.id === primary?.categoryId);

  if (readOnly) return <PaywallNotice backTo={`/customers/${customerId ?? ''}`} />;

  const prefillTitle = searchParams.get('styleTitle') ?? '';
  const prefillPrice = searchParams.get('amountCharged') ?? '';
  const prefillNotes = searchParams.get('notes') ?? '';
  const parsedDays = Number(searchParams.get('days'));
  const turnaroundDays = Number.isFinite(parsedDays) && parsedDays > 0 ? Math.round(parsedDays) : 14;

  const linkedLabel =
    primary && primaryCategory
      ? `${primaryCategory.name} · ${Object.values(primary.data).filter((value) => value !== null && value !== '').length} fields · ${formatShortDate(primary.updatedAt)}`
      : 'No garment measured yet';

  return (
    <ProjectForm
      title="New Job (Project)"
      subtitle={`${customer.data ? `For ${customer.data.fullName}` : 'For this customer'} · starts pending, due in ${turnaroundDays} days`}
      submitLabel="Save job"
      initialValues={{
        ...EMPTY_PROJECT_FORM,
        name: prefillTitle,
        amountCharged: prefillPrice,
        notes: prefillNotes,
        orderReceivedAt: todayISO(),
        expectedDeliveryAt: addDaysISO(turnaroundDays),
      }}
      busy={create.isPending}
      onClose={() => goBack(navigate, `/customers/${customerId}`)}
      aboveFields={
        <Card
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            paddingTop: spacing.md,
            paddingBottom: spacing.md,
          }}
          tone={linkGarment && primary ? 'brand' : 'default'}
        >
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
            <AppText variant="caption" color={colors.inkMuted}>
              Measurements
            </AppText>
            <AppText variant="label" weight="semiBold">
              {linkedLabel}
            </AppText>
          </div>
          {primary ? (
            <button
              type="button"
              role="switch"
              aria-checked={linkGarment}
              aria-label="Link this garment's measurements to the job"
              onClick={() => setLinkGarment((previous) => !previous)}
              style={{
                minHeight: layout.touchTarget,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                paddingLeft: spacing.md,
                paddingRight: spacing.md,
                borderRadius: radius.full,
                border: `1px solid ${linkGarment ? colors.primary : colors.borderStrong}`,
                backgroundColor: linkGarment ? colors.primary : 'transparent',
                cursor: 'pointer',
              }}
            >
              <AppText variant="caption" weight="semiBold" color={linkGarment ? colors.canvas : colors.inkMuted}>
                {linkGarment ? 'Linked' : 'Link'}
              </AppText>
            </button>
          ) : (
            <AppText variant="caption" color={colors.inkSubtle}>
              Measure first
            </AppText>
          )}
        </Card>
      }
      onSubmit={(values) => {
        if (!customerId) return;
        const linked = linkGarment ? primary?.categoryId : undefined;

        create.mutate(toNewProject(customerId, values, linked), {
          onSuccess: (project) => {
            toast.show({
              message: `${project.name} created · due ${formatLongDate(project.expectedDeliveryAt)}`,
              tone: 'success',
            });
            navigate(`/projects/${project.id}`, { replace: true });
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
    />
  );
}
