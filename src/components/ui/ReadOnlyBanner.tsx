import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { Button } from './Button';
import { Card } from './Card';
import { READ_ONLY_COPY } from '@/features/subscription/copy';
import { colors, spacing } from '@/theme';

type Props = {
  onRenew: () => void;
  /** Override the sentence, never the action. */
  message?: string;
};

/**
 * Shown at the top of every screen an expired account can still read. The
 * records stay visible; the only action is the paywall.
 */
export function ReadOnlyBanner({ onRenew, message = READ_ONLY_COPY.banner }: Props) {
  return (
    <Card tone="muted" accent="danger" style={styles.card}>
      <AppText variant="label" color={colors.danger}>
        {READ_ONLY_COPY.title}
      </AppText>
      <AppText variant="caption" color={colors.inkMuted}>
        {message}
      </AppText>
      <View style={styles.action}>
        <Button
          label={READ_ONLY_COPY.action}
          variant="secondary"
          fullWidth={false}
          onPress={onRenew}
          accessibilityHint="Opens the subscription screen"
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.xs },
  action: { alignItems: 'flex-start', paddingTop: spacing.xs },
});
