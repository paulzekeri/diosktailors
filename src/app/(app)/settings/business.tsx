import { Stack, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { PaywallNotice } from '@/components/ui/PaywallNotice';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { Wash } from '@/components/ui/Wash';
import { repositoryErrorCopy, toRepositoryError } from '@/data';
import { BusinessProfileForm } from '@/features/business/BusinessProfileForm';
import { toBusinessFormValues, toBusinessProfilePatch } from '@/features/business/validation';
import { useBusiness, useSaveBusiness } from '@/features/settings/queries';
import { useReadOnly } from '@/features/subscription/queries';
import { goBack } from '@/lib/navigation';
import { colors, layout, spacing } from '@/theme';

/**
 * Screen 33 — the same fields as onboarding, with the logo replace and a save.
 * A lapsed subscription shows the paywall notice instead of the form, so there is
 * no save button that could only fail.
 */
export default function BusinessSettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useToast();

  const readOnly = useReadOnly();
  const business = useBusiness();
  const save = useSaveBusiness();

  if (readOnly) return <PaywallNotice backTo="/settings" />;

  return (
    <View style={styles.page}>
      <Stack.Screen options={{ animation: 'slide_from_right' }} />
      <Wash variant="screen" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.md, paddingBottom: spacing.xxl + insets.bottom },
        ]}
        keyboardShouldPersistTaps="handled"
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
          <AppText variant="h1">Business profile</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            What customers see when you message them. Changes apply everywhere immediately.
          </AppText>
        </View>

        {business.isLoading ? (
          <SkeletonList rows={3} />
        ) : business.isError || !business.data ? (
          <EmptyState
            tone="error"
            title="Could not load your business"
            description={repositoryErrorCopy[toRepositoryError(business.error).code]}
            actionLabel="Try again"
            onAction={() => void business.refetch()}
          />
        ) : (
          <BusinessProfileForm
            key={business.data.id}
            initial={toBusinessFormValues(business.data)}
            submitLabel="Save changes"
            busy={save.isPending}
            onSubmit={(values) =>
              save.mutate(toBusinessProfilePatch(values), {
                onSuccess: () =>
                  toast.show({ message: 'Business profile saved', tone: 'success' }),
                onError: (error) =>
                  toast.show({
                    message: repositoryErrorCopy[toRepositoryError(error).code],
                    tone: 'danger',
                    duration: 6000,
                  }),
              })
            }
            footer={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Back to settings"
                onPress={() => goBack(router, '/settings')}
                style={styles.done}
              >
                <AppText variant="label" color={colors.inkMuted} center>
                  Done
                </AppText>
              </Pressable>
            }
          />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: layout.gutter, gap: spacing.lg },
  back: { minHeight: layout.touchTarget, justifyContent: 'center', alignSelf: 'flex-start' },
  header: { gap: spacing.xxs },
  done: { minHeight: layout.touchTarget, alignItems: 'center', justifyContent: 'center' },
});
