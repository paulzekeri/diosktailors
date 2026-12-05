import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Fragment, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { goBack } from '@/lib/navigation';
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
import { useReadOnly } from '@/features/subscription/queries';
import { EMPTY_PROJECT_FORM, toNewProject } from '@/features/projects/validation';
import { addDaysISO, formatLongDate, formatShortDate, todayISO } from '@/lib/date';
import { colors, layout, radius, spacing } from '@/theme';

/**
 * Screen 25 (§5): new job for a customer. Defaults to `pending` and two weeks out,
 * and links the **garment** the job is for (R2.2) — by default the customer's most
 * recently measured one, so the job can print its numbers.
 */
export default function NewProjectScreen() {
  const { id: customerId } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();

  const customer = useCustomer(customerId);
  const measurements = useCustomerMeasurements(customerId);
  const categories = useLiveCategories();
  const create = useCreateProject();
  const readOnly = useReadOnly();
  const [linkGarment, setLinkGarment] = useState(true);

  /** `listByCustomer` is newest first, so the first row is the garment to suggest. */
  const primary = measurements.data?.[0];
  const primaryCategory = categories.data?.find((row) => row.id === primary?.categoryId);

  if (readOnly) return <PaywallNotice backTo={`/customers/${customerId ?? ''}`} />;

  const linkedLabel = primary && primaryCategory
    ? `${primaryCategory.name} · ${Object.values(primary.data).filter((value) => value !== null && value !== '').length} fields · ${formatShortDate(primary.updatedAt)}`
    : 'No garment measured yet';

  return (
    <Fragment>
      <Stack.Screen options={{ presentation: 'modal' }} />
      <ProjectForm
        title="New Job (Project)"
        subtitle={`${customer.data ? `For ${customer.data.fullName}` : 'For this customer'} · starts pending, due in two weeks`}
        submitLabel="Save job"
        initialValues={{
          ...EMPTY_PROJECT_FORM,
          orderReceivedAt: todayISO(),
          expectedDeliveryAt: addDaysISO(14),
        }}
        busy={create.isPending}
        onClose={() => goBack(router, `/customers/${customerId}`)}
        aboveFields={
          <Card style={styles.measureCard} tone={linkGarment && primary ? 'brand' : 'default'}>
            <View style={styles.measureCopy}>
              <AppText variant="caption" color={colors.inkMuted}>
                Measurements
              </AppText>
              <AppText variant="label" weight="semiBold">
                {linkedLabel}
              </AppText>
            </View>
            {primary ? (
              <Pressable
                accessibilityRole="switch"
                accessibilityState={{ checked: linkGarment }}
                accessibilityLabel="Link this garment's measurements to the job"
                onPress={() => setLinkGarment((previous) => !previous)}
                style={[styles.linkToggle, linkGarment && styles.linkToggleOn]}
              >
                <AppText variant="caption" weight="semiBold" color={linkGarment ? colors.canvas : colors.inkMuted}>
                  {linkGarment ? 'Linked' : 'Link'}
                </AppText>
              </Pressable>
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

          create.mutate(toNewProject(customerId, values, linked) as never, {
            onSuccess: (project) => {
              toast.show({
                message: `${project.name} created · due ${formatLongDate(project.expectedDeliveryAt)}`,
                tone: 'success',
              });
              router.replace(`/projects/${project.id}` as never);
            },
            onError: (error) => {
              toast.show({ message: repositoryErrorCopy[toRepositoryError(error).code], tone: 'danger', duration: 6000 });
            },
          });
        }}
      />
    </Fragment>
  );
}

const styles = StyleSheet.create({
  measureCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  measureCopy: { flex: 1, gap: spacing.xxs },
  linkToggle: {
    minHeight: layout.touchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  linkToggleOn: { backgroundColor: colors.primary, borderColor: colors.primary },
});
