import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { AppText } from './AppText';
import { alpha, colors, layout, radius, shadows, spacing } from '@/theme';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'whatsapp';

type Props = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  /** Leading glyph — sits in a fixed 24px slot when a trailing glyph is present. */
  icon?: ReactNode;
  /** Trailing affordance (chevron). Its presence switches on the reference's slot layout. */
  trailingIcon?: ReactNode;
  /** `lg` is the landing/marketing height (56px primary, 50px outline). */
  size?: 'md' | 'lg';
  /** Pill silhouette (landing CTAs). */
  pill?: boolean;
  accessibilityHint?: string;
};

const VARIANTS: Record<
  Variant,
  { container: ViewStyle; text: string; spinner: string; shadow?: ViewStyle; gloss?: string }
> = {
  primary: {
    container: { backgroundColor: colors.primary },
    text: colors.white,
    spinner: colors.white,
    shadow: shadows.brand,
    gloss: 'rgba(255,255,255,0.22)',
  },
  secondary: {
    container: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong },
    text: colors.ink,
    spinner: colors.primary,
    shadow: shadows.ambient,
  },
  /** The reference's outlined marketing CTA: ivory glass, 1.5px green rule, forest label. */
  outline: {
    container: {
      backgroundColor: alpha(colors.canvas, 0.85),
      borderWidth: 1.5,
      borderColor: colors.primary,
      minHeight: 50,
    },
    text: colors.primaryDeep,
    spinner: colors.primary,
  },
  ghost: { container: { backgroundColor: 'transparent' }, text: colors.primary, spinner: colors.primary },
  danger: {
    container: { backgroundColor: colors.danger },
    text: colors.white,
    spinner: colors.white,
    shadow: { shadowColor: colors.danger, shadowOpacity: 0.2, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 5 },
    gloss: 'rgba(255,255,255,0.2)',
  },
  whatsapp: {
    container: { backgroundColor: colors.whatsappDeep },
    text: colors.white,
    spinner: colors.white,
    shadow: { shadowColor: colors.whatsappDeep, shadowOpacity: 0.2, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 5 },
    gloss: 'rgba(255,255,255,0.2)',
  },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  fullWidth = true,
  icon,
  trailingIcon,
  size = 'md',
  pill = false,
  accessibilityHint,
}: Props) {
  const v = VARIANTS[variant];
  const isDisabled = disabled || loading;
  /** The reference CTA: icon slot · centred label · chevron slot. */
  const slotted = Boolean(icon && trailingIcon);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        size === 'lg' && styles.large,
        pill && styles.pill,
        slotted && styles.slotted,
        fullWidth && styles.fullWidth,
        v.container,
        !isDisabled && v.shadow,
        pressed && !isDisabled && styles.pressed,
        isDisabled && styles.disabled,
      ]}
    >
      {v.gloss ? (
        <View pointerEvents="none" style={[styles.gloss, { backgroundColor: v.gloss }]} />
      ) : null}
      {loading ? (
        <ActivityIndicator color={v.spinner} />
      ) : slotted ? (
        <>
          <View style={styles.slot}>{icon}</View>
          <AppText variant="bodyLg" weight="semiBold" color={v.text} style={[styles.label, styles.slotLabel]}>
            {label}
          </AppText>
          <View style={styles.slotEnd}>{trailingIcon}</View>
        </>
      ) : (
        <View style={styles.content}>
          {icon}
          <AppText variant="bodyLg" weight="semiBold" color={v.text} style={styles.label}>
            {label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: layout.buttonHeight,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  large: { minHeight: 56 },
  pill: { borderRadius: radius.full },
  slotted: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.xxl },
  slot: { width: 24, alignItems: 'flex-start', justifyContent: 'center' },
  slotEnd: { width: 24, alignItems: 'flex-end', justifyContent: 'center' },
  slotLabel: { flex: 1, textAlign: 'center' },
  fullWidth: { alignSelf: 'stretch' },
  content: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  label: { letterSpacing: 0.1 },
  gloss: {
    position: 'absolute',
    top: 1,
    left: spacing.lg,
    right: spacing.lg,
    height: 1,
  },
  pressed: { opacity: 0.92, transform: [{ scale: 0.985 }] },
  disabled: { opacity: 0.4 },
});
