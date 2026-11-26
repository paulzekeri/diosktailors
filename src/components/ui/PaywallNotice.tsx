import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from './AppText';
import { Button } from './Button';
import { Card } from './Card';
import { Wash } from './Wash';
import { READ_ONLY_COPY } from '@/features/subscription/copy';
import { goBack } from '@/lib/navigation';
import { colors, layout, spacing } from '@/theme';

/**
 * Rendered **instead of** a create/edit screen when the subscription has lapsed.
 * The write screens mount no form at all, so there is no way around the gate in
 * the UI — and the repository would reject the write anyway.
 */
export function PaywallNotice({ backTo = '/' }: { backTo?: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.page}>
      <Wash variant="screen" />
      <View style={[styles.content, { paddingTop: insets.top + spacing.xxl }]}>
        <Card tone="brand" style={styles.card}>
          <AppText variant="h2">{READ_ONLY_COPY.title}</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            {READ_ONLY_COPY.banner}
          </AppText>
          <AppText variant="caption" color={colors.inkSubtle}>
            Nothing has been deleted and nothing is lost — every customer, measurement and job is still on file.
          </AppText>

          <View style={styles.actions}>
            <Button
              label={READ_ONLY_COPY.action}
              onPress={() => router.push('/settings/subscription' as never)}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={READ_ONLY_COPY.back}
              onPress={() => goBack(router, backTo)}
              style={styles.back}
            >
              <AppText variant="label" color={colors.inkMuted} center>
                {READ_ONLY_COPY.back}
              </AppText>
            </Pressable>
          </View>
        </Card>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  content: { flex: 1, paddingHorizontal: layout.gutter, justifyContent: 'center' },
  card: { gap: spacing.md },
  actions: { gap: spacing.md, paddingTop: spacing.sm },
  back: { minHeight: layout.touchTarget, alignItems: 'center', justifyContent: 'center' },
});
