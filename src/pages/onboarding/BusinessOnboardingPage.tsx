import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Stepper } from '@/components/ui/Stepper';
import { BusinessProfileForm } from '@/features/business/BusinessProfileForm';
import { useOnboarding } from '@/features/onboarding/OnboardingProvider';
import { goBack } from '@/lib/navigation';
import { colors, spacing } from '@/theme';

export function BusinessOnboardingPage() {
  const navigate = useNavigate();
  const { draft, update } = useOnboarding();

  return (
    <Screen contentStyle={{ paddingTop: spacing.xl, gap: spacing.lg }}>
      <Stepper step={2} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
        <AppText variant="h1">Your business</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          This is what your customers see when you message them.
        </AppText>
      </div>

      <BusinessProfileForm
        initial={{
          businessName: draft.businessName,
          whatsapp: draft.whatsappInput,
          phone: draft.phoneInput,
          email: draft.email,
          logoUrl: draft.logoUrl,
          address: draft.address,
          country: draft.country,
          state: draft.state,
          town: draft.town,
          instagram: draft.instagram,
          facebook: draft.facebook,
          tiktok: draft.tiktok,
          registrationInfo: draft.registrationInfo,
          discoverableInDirectory: draft.discoverableInDirectory,
        }}
        submitLabel="Continue"
        onSubmit={(values) => {
          update({
            businessName: values.businessName,
            whatsappInput: values.whatsapp,
            phoneInput: values.phone,
            email: values.email,
            logoUrl: values.logoUrl,
            address: values.address,
            country: values.country,
            state: values.state,
            town: values.town,
            instagram: values.instagram,
            facebook: values.facebook,
            tiktok: values.tiktok,
            registrationInfo: values.registrationInfo,
            discoverableInDirectory: values.discoverableInDirectory,
          });
          navigate('/onboarding/units');
        }}
        footer={
          <button
            type="button"
            aria-label="Back to welcome"
            onClick={() => goBack(navigate, '/onboarding/welcome')}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              alignSelf: 'center',
              padding: spacing.xs,
            }}
          >
            <AppText variant="label" color={colors.inkMuted} center>
              Back
            </AppText>
          </button>
        }
      />
    </Screen>
  );
}
