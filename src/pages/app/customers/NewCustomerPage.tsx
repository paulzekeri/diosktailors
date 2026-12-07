import { useNavigate } from 'react-router-dom';

import { PaywallNotice } from '@/components/ui/PaywallNotice';
import { useToast } from '@/components/ui/Toast';
import { repositoryErrorCopy, toRepositoryError } from '@/data';
import { CustomerForm } from '@/features/customers/CustomerForm';
import { useCreateCustomer } from '@/features/customers/queries';
import { toNewCustomer } from '@/features/customers/validation';
import { useReadOnly } from '@/features/subscription/queries';
import { goBack } from '@/lib/navigation';

/**
 * Same form as edit, opened as a modal flow. Saving goes straight to the new profile.
 */
export function NewCustomerPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const create = useCreateCustomer();
  const readOnly = useReadOnly();

  if (readOnly) return <PaywallNotice backTo="/customers" />;

  return (
    <CustomerForm
      title="New customer"
      subtitle="Name and phone are all you need. Measurements come next."
      submitLabel="Save customer"
      busy={create.isPending}
      onClose={() => goBack(navigate, '/customers')}
      onSubmit={(values) => {
        create.mutate(toNewCustomer(values), {
          onSuccess: (customer) => {
            toast.show({
              message: `${customer.fullName.split(' ')[0]} added to your book`,
              tone: 'success',
            });
            navigate(`/customers/${customer.id}`, { replace: true });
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
