import type { CSSProperties, ReactNode } from 'react';

import { AppText } from './AppText';
import { ChevronRightIcon } from './icons';
import { colors, layout, radius, shadows, spacing } from '@/theme';

export type SettingsRow = {
  /** Stable key — the row label is user-facing copy and may change. */
  key: string;
  label: string;
  /** Optional leading 20–24px icon for fast visual scanning. */
  icon?: ReactNode;
  /** Optional subtle surface behind the leading icon; omit for clean unboxed outline icons. */
  iconBg?: string;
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
  /** `card` is rounded grouped settings; `flush` is edge-to-edge full-width list rows. */
  variant?: 'card' | 'flush';
};

/**
 * One section of tappable rows — shared by More, Settings, Preferences, and Support.
 */
export function SettingsSection({ title, rows, footnote, variant = 'card' }: Props) {
  const isFlush = variant === 'flush';

  const containerStyle: CSSProperties = isFlush
    ? {
        backgroundColor: colors.surface,
        borderTop: `1px solid ${colors.hairline}`,
        borderBottom: `1px solid ${colors.hairline}`,
        overflow: 'hidden',
      }
    : {
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        border: `1px solid ${colors.border}`,
        overflow: 'hidden',
        ...shadows.ambient,
      };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
      {title ? (
        <AppText
          variant="micro"
          color={colors.inkSubtle}
          style={isFlush ? { paddingLeft: layout.gutter, paddingRight: layout.gutter } : undefined}
        >
          {title}
        </AppText>
      ) : null}

      <div style={containerStyle}>
        {rows.map((row, index) => {
          const pressable = Boolean(row.onPress) && !row.disabled;
          const isLast = index === rows.length - 1;

          const rowStyle: CSSProperties = {
            width: '100%',
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            gap: isFlush ? spacing.md + 2 : spacing.md,
            paddingLeft: spacing.lg,
            paddingRight: spacing.lg,
            paddingTop: isFlush ? spacing.md + 2 : spacing.md,
            paddingBottom: isFlush ? spacing.md + 2 : spacing.md,
            minHeight: isFlush ? 58 : 54,
            borderTop: 'none',
            borderLeft: 'none',
            borderRight: 'none',
            borderBottom: isLast ? 'none' : `1px solid ${colors.hairline}`,
            backgroundColor: 'transparent',
            opacity: row.disabled ? 0.55 : 1,
            textAlign: 'left',
          };

          const content = (
            <>
              {row.icon ? (
                <span
                  aria-hidden="true"
                  style={
                    row.iconBg
                      ? {
                          width: 36,
                          height: 36,
                          borderRadius: radius.sm,
                          backgroundColor: row.iconBg,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }
                      : {
                          width: 28,
                          height: 28,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }
                  }
                >
                  {row.icon}
                </span>
              ) : null}

              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
                <AppText
                  variant={isFlush ? 'bodyLg' : 'body'}
                  weight={isFlush ? 'medium' : 'regular'}
                  color={row.destructive ? colors.danger : row.disabled ? colors.inkMuted : colors.ink}
                >
                  {row.label}
                </AppText>
                {row.hint ? (
                  <AppText variant="caption" color={colors.inkMuted}>
                    {row.hint}
                  </AppText>
                ) : null}
              </div>

              {row.value ? (
                <AppText
                  variant="caption"
                  color={colors.inkMuted}
                  numberOfLines={1}
                  style={{ maxWidth: '42%', textAlign: 'right', flexShrink: 0 }}
                >
                  {row.value}
                </AppText>
              ) : null}

              {pressable ? (
                <span aria-hidden="true" style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                  <ChevronRightIcon size={16} color={row.destructive ? colors.danger : colors.inkSubtle} />
                </span>
              ) : null}
            </>
          );

          if (!pressable) {
            return (
              <div key={row.key} aria-label={row.label} style={rowStyle}>
                {content}
              </div>
            );
          }

          return (
            <button
              key={row.key}
              type="button"
              className="dioks-row-btn"
              aria-label={row.value ? `${row.label}, ${row.value}` : row.label}
              title={row.accessibilityHint}
              onClick={row.onPress}
              style={{ ...rowStyle, cursor: 'pointer' }}
            >
              {content}
            </button>
          );
        })}
      </div>

      {footnote ? (
        <AppText
          variant="caption"
          color={colors.inkSubtle}
          style={isFlush ? { paddingLeft: layout.gutter, paddingRight: layout.gutter } : undefined}
        >
          {footnote}
        </AppText>
      ) : null}
    </div>
  );
}

export const settingsRowHeight = layout.touchTarget;

