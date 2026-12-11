import { useState, type CSSProperties, type ReactNode } from 'react';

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
  type?: 'button' | 'submit';
  style?: CSSProperties;
};

const VARIANTS: Record<
  Variant,
  { container: CSSProperties; text: string; spinner: string; shadow?: CSSProperties; gloss?: string }
> = {
  primary: {
    container: { backgroundColor: colors.primarySolid, border: 'none' },
    text: colors.white,
    spinner: colors.white,
    shadow: shadows.brand,
    gloss: 'rgba(255,255,255,0.22)',
  },
  secondary: {
    container: { backgroundColor: colors.surface, border: `1px solid ${colors.borderStrong}` },
    text: colors.ink,
    spinner: colors.primary,
    shadow: shadows.ambient,
  },
  outline: {
    container: {
      backgroundColor: alpha(colors.canvas, 0.85),
      border: `1.5px solid ${colors.primary}`,
      minHeight: 50,
    },
    text: colors.primaryDeep,
    spinner: colors.primary,
  },
  ghost: {
    container: { backgroundColor: 'transparent', border: 'none' },
    text: colors.primary,
    spinner: colors.primary,
  },
  danger: {
    container: { backgroundColor: colors.dangerSolid, border: 'none' },
    text: colors.white,
    spinner: colors.white,
    shadow: { boxShadow: '0 6px 14px rgba(179, 38, 30, 0.22)' },
    gloss: 'rgba(255,255,255,0.2)',
  },
  whatsapp: {
    container: { backgroundColor: colors.whatsappDeep, border: 'none' },
    text: colors.white,
    spinner: colors.white,
    shadow: { boxShadow: '0 6px 14px rgba(18, 140, 126, 0.22)' },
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
  type = 'button',
  style,
}: Props) {
  const [pressed, setPressed] = useState(false);
  const v = VARIANTS[variant];
  const isDisabled = disabled || loading;
  const slotted = Boolean(icon && trailingIcon);

  const buttonStyle: CSSProperties = {
    position: 'relative',
    minHeight: size === 'lg' ? 56 : layout.buttonHeight,
    borderRadius: pill ? radius.full : radius.md,
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: slotted ? 'space-between' : 'center',
    paddingLeft: slotted ? spacing.xxl : spacing.xl,
    paddingRight: slotted ? spacing.xxl : spacing.xl,
    width: fullWidth ? '100%' : 'auto',
    cursor: isDisabled ? 'not-allowed' : 'pointer',
    opacity: isDisabled ? 0.4 : pressed ? 0.92 : 1,
    transform: pressed && !isDisabled ? 'scale(0.985)' : 'scale(1)',
    transition: 'transform 120ms ease, opacity 120ms ease',
    ...v.container,
    ...(!isDisabled ? v.shadow : undefined),
    ...style,
  };

  return (
    <button
      type={type}
      className="dioks-btn"
      aria-label={label}
      title={accessibilityHint}
      aria-busy={loading}
      disabled={isDisabled}
      onClick={onPress}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      style={buttonStyle}
    >
      {v.gloss ? (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 1,
            left: spacing.lg,
            right: spacing.lg,
            height: 1,
            backgroundColor: v.gloss,
            pointerEvents: 'none',
          }}
        />
      ) : null}

      {loading ? (
        <span
          aria-hidden="true"
          className="animate-spin"
          style={{
            width: 18,
            height: 18,
            borderRadius: '50%',
            border: `2px solid ${alpha(v.spinner, 0.25)}`,
            borderTopColor: v.spinner,
            display: 'inline-block',
          }}
        />
      ) : slotted ? (
        <>
          <span style={{ width: 24, display: 'flex', alignItems: 'center', justifyContent: 'flex-start' }}>
            {icon}
          </span>
          <AppText
            variant="bodyLg"
            weight="semiBold"
            color={v.text}
            style={{ flex: 1, textAlign: 'center', letterSpacing: 0.1 }}
          >
            {label}
          </AppText>
          <span style={{ width: 24, display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
            {trailingIcon}
          </span>
        </>
      ) : (
        <span style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          {icon}
          <AppText variant="bodyLg" weight="semiBold" color={v.text} style={{ letterSpacing: 0.1 }}>
            {label}
          </AppText>
          {trailingIcon}
        </span>
      )}
    </button>
  );
}
