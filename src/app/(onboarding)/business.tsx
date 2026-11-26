import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Stepper } from '@/components/ui/Stepper';
import { BusinessProfileForm } from '@/features/business/BusinessProfileForm';
import { useOnboarding } from '@/features/onboarding/OnboardingProvider';
import { goBack } from '@/lib/navigation';
import { colors, spacing } from '@/theme';

/**
 * Screen 10 — the same fields settings edits later (`BusinessProfileForm`).
 * The draft is only written when the step is valid, so backing out of onboarding
 * never half-saves a business.
 */
export default function BusinessProfileScreen() {
  const router = useRouter();
  const { draft, update } = useOnboarding();

  return (
    <Screen contentStyle={styles.content}>
      <Stepper step={2} />

      <View style={styles.headline}>
        <AppText variant="h1">Your business</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          This is what your customers see when you message them.
        </AppText>
      </View>

      <BusinessProfileForm
        initial={{
          businessName: draft.businessName,
          whatsapp: draft.whatsappInput,
          phone: draft.phoneInput,
          email: draft.email,
          logoUrl: draft.logoUrl,
          address: draft.address,
          instagram: draft.instagram,
          facebook: draft.facebook,
          tiktok: draft.tiktok,
          registrationInfo: draft.registrationInfo,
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
            instagram: values.instagram,
            facebook: values.facebook,
            tiktok: values.tiktok,
            registrationInfo: values.registrationInfo,
          });
          router.push('/unit-and-template');
        }}
        footer={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to welcome"
            onPress={() => goBack(router, '/welcome')}
          >
            <AppText variant="label" color={colors.inkMuted} center>
              Back
            </AppText>
          </Pressable>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: spacing.xl, gap: spacing.lg },
  headline: { gap: spacing.xs },
});
