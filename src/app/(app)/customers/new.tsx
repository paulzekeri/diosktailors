import { Stack, useRouter } from 'expo-router';
import { Fragment } from 'react';

import { goBack } from '@/lib/navigation';
import { PaywallNotice } from '@/components/ui/PaywallNotice';
import { useToast } from '@/components/ui/Toast';
import { repositoryErrorCopy, toRepositoryError } from '@/data';
import { CustomerForm } from '@/features/customers/CustomerForm';
import { useCreateCustomer } from '@/features/customers/queries';
import { useReadOnly } from '@/features/subscription/queries';
import { toNewCustomer } from '@/features/customers/validation';

/**
 * Screen 19 — same form as edit, opened as a modal (create flows are modals,
 * never tabs). Saving goes straight to the new profile.
 */
export default function NewCustomerScreen() {
  const router = useRouter();
  const toast = useToast();
  const create = useCreateCustomer();
  const readOnly = useReadOnly();

  if (readOnly) return <PaywallNotice backTo="/customers" />;

  return (
    <Fragment>
      <Stack.Screen options={{ presentation: 'modal' }} />
      <CustomerForm
        title="New customer"
        subtitle="Name and phone are all you need. Measurements come next."
        submitLabel="Save customer"
        busy={create.isPending}
        onClose={() => goBack(router, "/customers")}
        onSubmit={(values) => {
          create.mutate(toNewCustomer(values), {
            onSuccess: (customer) => {
              toast.show({ message: `${customer.fullName.split(' ')[0]} added to your book`, tone: 'success' });
              router.replace(`/customers/${customer.id}` as never);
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
    </Fragment>
  );
}
