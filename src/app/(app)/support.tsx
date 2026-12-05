import { useRouter } from 'expo-router';
import { Linking, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { SettingsSection, type SettingsRow } from '@/components/ui/SettingsSection';
import { useBusiness } from '@/features/settings/queries';
import { goBack } from '@/lib/navigation';
import { whatsappUrl } from '@/lib/phone';
import { colors, layout, spacing } from '@/theme';

const FAQ: ReadonlyArray<{ q: string; a: string }> = [
  {
    q: 'How do I measure a customer?',
    a: 'Open the customer, tap Measure, and pick the garment. The form shows only that garment’s fields, and saving again corrects the same record.',
  },
  {
    q: 'Where did my old measurements go?',
    a: 'Nothing was deleted. Numbers recorded before measurements became per-garment are filed under Custom / Other on the customer.',
  },
  {
    q: 'Can I send a measurement to another tailor?',
    a: 'Yes. Tap Share on any measured garment and change the number to theirs — they do not need this app.',
  },
  {
    q: 'What happens when my plan expires?',
    a: 'You keep reading everything and nothing is deleted. Renewing restores editing immediately.',
  },
];

/**
 * Screen 48 (§5.2a) — **Support** (R2.3). WhatsApp-first, because real in-app chat
 * needs the backend, message history and moderation: that is V3. The disabled "Chat"
 * row is the planning hook, not a broken button.
 */
export default function SupportScreen() {
  const router = useRouter();
  const business = useBusiness();

  function chatOnWhatsApp() {
    const url = whatsappUrl(business.data?.whatsappNumber, 'Hello DIOKS support,');
    if (url) void Linking.openURL(url);
  }

  const rows: SettingsRow[] = [
    {
      key: 'whatsapp',
      label: 'Chat on WhatsApp',
      hint: 'A person replies during working hours',
    },
    {
      key: 'chat',
      label: 'In-app chat',
      hint: 'Needs the backend — planned for V3',
      value: 'Coming soon',
      disabled: true,
    },
  ];

  return (
    <Screen>
      <AppText
        accessibilityRole="button"
        accessibilityLabel="Back"
        variant="label"
        weight="semiBold"
        color={colors.primary}
        onPress={() => goBack(router, '/more')}
        style={styles.back}
      >
        ← More
      </AppText>

      <View style={styles.header}>
        <AppText variant="h1">Support</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          Quick answers first; WhatsApp when they are not enough.
        </AppText>
      </View>

      <Button label="Chat on WhatsApp" variant="whatsapp" onPress={chatOnWhatsApp} />
      <SettingsSection title="Chat" rows={rows} />

      <SettingsSection
        title="Common questions"
        rows={FAQ.map((entry) => ({
          key: entry.q,
          label: entry.q,
          hint: entry.a,
        }))}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { minHeight: layout.touchTarget, paddingTop: spacing.sm },
  header: { gap: spacing.xs },
});
