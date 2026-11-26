import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { colors, layout, radius, shadows, spacing } from '@/theme';

export type SettingsRow = {
  /** Stable key — the row label is user-facing copy and may change. */
  key: string;
  label: string;
  /** Right-aligned state: `Inches`, `Free trial · 9 days left`, `2`. */
  value?: string;
  /** Second line, only when the value needs a sentence. */
  hint?: string;
  onPress?: () => void;
  disabled?: boolean;
  destructive?: boolean;
  accessibilityHint?: string;
};

type Props = {
  title?: string;
  rows: SettingsRow[];
  /** Small print under the card (permission notes, phase caveats). */
  footnote?: string;
};

/**
 * One card of tappable rows — the settings hub, preferences and the danger zone
 * all share it. 52px rows (≥44px targets), the chevron only when the row leads
 * somewhere, and destructive rows in `danger` rather than a red background.
 */
export function SettingsSection({ title, rows, footnote }: Props) {
  return (
    <View style={styles.section}>
      {title ? (
        <AppText variant="micro" color={colors.inkSubtle}>
          {title}
        </AppText>
      ) : null}

      <View style={styles.card}>
        {rows.map((row, index) => {
          const pressable = Boolean(row.onPress) && !row.disabled;
          const content = (
            <>
              <View style={styles.copy}>
                <AppText
                  variant="body"
                  color={row.destructive ? colors.danger : row.disabled ? colors.inkMuted : colors.ink}
                >
                  {row.label}
                </AppText>
                {row.hint ? (
                  <AppText variant="caption" color={colors.inkMuted}>
                    {row.hint}
                  </AppText>
                ) : null}
              </View>
              {row.value ? (
                <AppText variant="caption" color={colors.inkMuted} numberOfLines={1} style={styles.value}>
                  {row.value}
                </AppText>
              ) : null}
              {pressable ? (
                <AppText variant="body" color={colors.inkSubtle}>
                  ›
                </AppText>
              ) : null}
            </>
          );

          const shared = [styles.row, index === rows.length - 1 && styles.lastRow, row.disabled && styles.disabled];

          if (!pressable) {
            return (
              <View key={row.key} style={shared} accessibilityLabel={row.label}>
                {content}
              </View>
            );
          }

          return (
            <Pressable
              key={row.key}
              accessibilityRole="button"
              accessibilityLabel={row.value ? `${row.label}, ${row.value}` : row.label}
              accessibilityHint={row.accessibilityHint}
              onPress={row.onPress}
              style={({ pressed }) => [...shared, pressed && styles.pressed]}
            >
              {content}
            </Pressable>
          );
        })}
      </View>

      {footnote ? (
        <AppText variant="caption" color={colors.inkSubtle}>
          {footnote}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadows.ambient,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 52,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  lastRow: { borderBottomWidth: 0 },
  copy: { flex: 1, gap: spacing.xxs },
  value: { maxWidth: '48%', textAlign: 'right' },
  pressed: { backgroundColor: colors.surfaceMuted },
  disabled: { opacity: 0.55 },
});

export const settingsRowHeight = layout.touchTarget;
