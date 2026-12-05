import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ReadOnlyBanner } from '@/components/ui/ReadOnlyBanner';
import { SettingsSection, type SettingsRow } from '@/components/ui/SettingsSection';
import { SkeletonList } from '@/components/ui/Skeleton';
import { repositoryErrorCopy, toRepositoryError } from '@/data';
import { goBack } from '@/lib/navigation';
import { useAuth } from '@/features/auth/AuthProvider';
import { useDeletedCustomers } from '@/features/customers/queries';
import { useBusiness, useBusinessSettings } from '@/features/settings/queries';
import { subscriptionRowValue } from '@/features/subscription/copy';
import { useReadOnly, useSubscription } from '@/features/subscription/queries';
import { useWhatsAppTemplates } from '@/features/whatsapp/queries';
import { formatLongDate } from '@/lib/date';
import { formatPhoneDisplay } from '@/lib/phone';
import { subscriptionKeyDate, subscriptionPhase } from '@/lib/subscription';
import { colors, layout, spacing } from '@/theme';

/**
 * Screen 18 — the settings hub. Every row leads somewhere real: the phase
 * placeholders that used to sit here are gone. Expired accounts get the
 * read-only banner and the plan row instead of hidden actions.
 */
export default function SettingsScreen() {
  const router = useRouter();
  const { signOut } = useAuth();

  const business = useBusiness();
  const settings = useBusinessSettings();
  const subscription = useSubscription();
  const readOnly = useReadOnly();
  const whatsapp = useWhatsAppTemplates();
  const deleted = useDeletedCustomers();

  const phase = subscription.data ? subscriptionPhase(subscription.data) : null;
  const planValue = subscription.data ? subscriptionRowValue(subscription.data) : 'Checking…';
  const keyDate = subscription.data ? subscriptionKeyDate(subscription.data) : null;
  const planHint =
    phase === 'trialing' && keyDate
      ? `Trial ends ${formatLongDate(keyDate)}`
      : phase === 'active' && keyDate
        ? `Renews ${formatLongDate(keyDate)}`
        : phase === 'expired'
          ? 'Your records are readable; changes are paused'
          : undefined;

  const studioRows: SettingsRow[] = [
    {
      key: 'business',
      label: 'Business profile',
      hint: business.data ? formatPhoneDisplay(business.data.whatsappNumber) : undefined,
      value: business.data?.businessName,
      onPress: () => router.push('/settings/business' as never),
      accessibilityHint: 'Name, logo, WhatsApp number, socials',
    },
    {
      key: 'preferences',
      label: 'Preferences',
      value: business.data
        ? `${business.data.preferredUnit === 'inches' ? 'Inches' : 'Centimetres'} · ${
            settings.data?.remindersEnabled ? 'reminders on' : 'reminders off'
          }`
        : undefined,
      onPress: () => router.push('/settings/preferences' as never),
      accessibilityHint: 'Units, default template, reminder time',
    },
    {
      key: 'categories',
      label: 'Garments & fields',
      value: 'Standard + yours',
      onPress: () => router.push('/settings/categories' as never),
      accessibilityHint: 'The garments you measure and the fields in each',
    },
    {
      key: 'whatsapp',
      label: 'WhatsApp messages',
      value: whatsapp.data ? `${whatsapp.data.length} templates` : undefined,
      onPress: () => router.push('/settings/whatsapp-templates' as never),
      accessibilityHint: 'Edit the messages you send customers',
    },
  ];

  const planRows: SettingsRow[] = [
    {
      key: 'subscription',
      label: 'Subscription & billing',
      value: planValue,
      hint: planHint,
      onPress: () => router.push('/settings/subscription' as never),
    },
    {
      key: 'referral',
      label: 'Refer & earn',
      value: business.data?.referralCode,
      onPress: () => router.push('/settings/referral' as never),
    },
  ];

  const dataRows: SettingsRow[] = [
    {
      key: 'export',
      label: 'Export my data',
      value: 'CSV or JSON',
      onPress: () => router.push('/settings/export' as never),
    },
    {
      key: 'trash',
      label: 'Recently deleted',
      value: deleted.data?.length ? `${deleted.data.length}` : 'Empty',
      onPress: () => router.push('/trash' as never),
      accessibilityHint: 'Restore a deleted customer or delete permanently',
    },
    {
      key: 'danger',
      label: 'Danger zone',
      hint: 'Sign out everywhere, delete account',
      destructive: true,
      onPress: () => router.push('/settings/danger' as never),
    },
  ];

  async function leave() {
    await signOut();
    router.replace('/');
  }

  return (
    <Screen contentStyle={styles.content} bottomPadding={spacing.xxl + layout.tabBarHeight}>
      <AppText
        accessibilityRole="button"
        accessibilityLabel="Back to More"
        variant="label"
        weight="semiBold"
        color={colors.primary}
        onPress={() => goBack(router, '/more')}
        style={styles.back}
      >
        ← More
      </AppText>
      <AppText variant="h1">Settings</AppText>

      {business.isError ? (
        <Card>
          <AppText variant="body" color={colors.danger}>
            {repositoryErrorCopy[toRepositoryError(business.error).code]}
          </AppText>
          <View style={styles.cardAction}>
            <Button
              label="Try again"
              variant="secondary"
              fullWidth={false}
              onPress={() => void business.refetch()}
            />
          </View>
        </Card>
      ) : null}

      {readOnly ? <ReadOnlyBanner onRenew={() => router.push('/settings/subscription' as never)} /> : null}

      {business.isLoading ? (
        <SkeletonList rows={2} />
      ) : business.data ? (
        <Card
          style={styles.businessCard}
          accent="gold"
          onPress={() => router.push('/settings/business' as never)}
          accessibilityLabel={`Business profile for ${business.data.businessName}`}
        >
          <Avatar name={business.data.businessName} uri={business.data.logoUrl} size="lg" />
          <View style={styles.businessCopy}>
            <AppText variant="label">{business.data.businessName}</AppText>
            <AppText variant="caption" color={colors.inkMuted}>
              {formatPhoneDisplay(business.data.whatsappNumber)}
            </AppText>
            <AppText variant="caption" color={colors.inkSubtle}>
              Referral code {business.data.referralCode}
            </AppText>
          </View>
        </Card>
      ) : null}

      <SettingsSection title="Studio" rows={studioRows} />
      <SettingsSection title="Plan" rows={planRows} />
      <SettingsSection
        title="Data"
        rows={dataRows}
        footnote={`Deleted customers stay recoverable for 30 days. ${
          deleted.data?.length ? `${deleted.data.length} in the bin.` : 'The bin is empty.'
        }`}
      />

      <Button label="Sign out" variant="secondary" onPress={() => void leave()} />

      <View style={styles.footer}>
        <AppText variant="caption" color={colors.inkSubtle} center>
          DIOKS FashionSuite · Preview build · Phase 9
        </AppText>
        <AppText variant="caption" color={colors.inkSubtle} center>
          DIOKS TAILORS · Lagos, Nigeria
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: spacing.lg, gap: spacing.lg },
  back: { minHeight: layout.touchTarget, paddingTop: spacing.sm },
  cardAction: { alignItems: 'flex-start', paddingTop: spacing.md },
  businessCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  businessCopy: { flex: 1, gap: spacing.xxs },
  footer: { gap: spacing.xs, marginTop: spacing.sm },
});
