import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SettingsSection, type SettingsRow } from '@/components/ui/SettingsSection';
import { useAuth } from '@/features/auth/AuthProvider';
import { COMING_SOON } from '@/features/plans/entitlements';
import { colors, spacing } from '@/theme';

/**
 * Screen 47 (§5.2a) — the **More** hub (R2.3), now the fifth tab. Settings moved in
 * here, and every future item has its row already: income tracker, community,
 * catalog and bulk entry are labelled **coming soon** rather than hidden, so the
 * roadmap is visible without pretending the feature exists.
 */
export default function MoreScreen() {
  const router = useRouter();
  const { signOut } = useAuth();

  const soon = (label: string, hint: string): SettingsRow => ({
    key: label,
    label,
    hint,
    value: 'Coming soon',
    disabled: true,
  });

  const rows: SettingsRow[] = [
    {
      key: 'settings',
      label: 'Settings',
      hint: 'Studio, plan, data, reminders',
      onPress: () => router.push('/settings' as never),
    },
    {
      key: 'categories',
      label: 'Garments & fields',
      hint: 'What you measure, and the fields in each',
      onPress: () => router.push('/settings/categories' as never),
    },
    {
      key: 'support',
      label: 'Support',
      hint: 'Questions and WhatsApp chat',
      onPress: () => router.push('/support' as never),
    },
  ];

  return (
    <Screen>
      <View style={styles.header}>
        <AppText variant="h1">More</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          Everything that is not day-to-day work lives here.
        </AppText>
      </View>

      <SettingsSection title="Your studio" rows={rows} />

      <SettingsSection
        title="Coming soon"
        rows={[
          soon('Income tracker', 'Fabrics, expenses and what the studio earned'),
          soon('Community', 'Tailors near you, by area'),
          soon('Catalog', 'Photos of finished work'),
          soon('Bulk entry', 'A whole class list in one go'),
        ]}
        footnote={`${COMING_SOON.length} features are planned. Nothing here is half-built.`}
      />

      <Card tone="muted">
        <Button label="Log out" variant="secondary" onPress={() => void signOut()} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.xs },
});
