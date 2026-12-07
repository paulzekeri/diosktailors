import { useState, type CSSProperties, type FocusEvent, type KeyboardEvent, type ReactNode } from 'react';

import { AppText } from './AppText';
import { alpha, colors, fontFamily, fontWeights, layout, radius, shadows, spacing } from '@/theme';

type Props = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: string;
  helper?: string;
  rightSlot?: ReactNode;
  placeholder?: string;
  secureTextEntry?: boolean;
  inputType?: 'text' | 'date';
  keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'decimal-pad' | 'numeric' | 'number-pad';
  inputMode?: 'text' | 'email' | 'tel' | 'decimal' | 'numeric' | 'search' | 'none' | 'url';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  autoComplete?: string;
  autoCorrect?: boolean;
  autoFocus?: boolean;
  maxLength?: number;
  multiline?: boolean;
  numberOfLines?: number;
  editable?: boolean;
  returnKeyType?: string;
  textContentType?: string;
  accessibilityLabel?: string;
  onFocus?: (event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onBlur?: (event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onSubmitEditing?: () => void;
  style?: CSSProperties;
};

function resolveInputType(
  keyboardType?: Props['keyboardType'],
  secureTextEntry?: boolean,
  inputType?: Props['inputType'],
): string {
  if (secureTextEntry) return 'password';
  if (inputType === 'date') return 'date';
  if (keyboardType === 'email-address') return 'email';
  if (keyboardType === 'phone-pad') return 'tel';
  return 'text';
}

export function TextField({
  label,
  value,
  onChangeText,
  error,
  helper,
  rightSlot,
  placeholder,
  secureTextEntry,
  inputType,
  keyboardType,
  inputMode,
  autoCapitalize,
  autoComplete,
  autoFocus,
  maxLength,
  multiline,
  numberOfLines = 3,
  editable = true,
  accessibilityLabel,
  onFocus,
  onBlur,
  onSubmitEditing,
  style,
}: Props) {
  const [focused, setFocused] = useState(false);

  const shellStyle: CSSProperties = {
    position: 'relative',
    minHeight: layout.inputHeight,
    display: 'flex',
    flexDirection: 'row',
    alignItems: multiline ? 'flex-start' : 'center',
    gap: spacing.sm,
    paddingLeft: spacing.lg,
    paddingRight: spacing.lg,
    border: `${focused ? 1.5 : 1}px solid ${
      error ? colors.danger : focused ? colors.primary : colors.borderStrong
    }`,
    borderRadius: radius.sm,
    backgroundColor: error || focused ? colors.surface : colors.surfaceWell,
    transition: 'border-color 150ms ease, box-shadow 150ms ease, background-color 150ms ease',
    ...(focused && !error ? shadows.focus : undefined),
  };

  const sharedInputStyle: CSSProperties = {
    flex: 1,
    width: '100%',
    minHeight: multiline ? numberOfLines * 22 + spacing.lg : layout.inputHeight - 2,
    color: colors.ink,
    fontFamily: fontFamily.regular,
    fontWeight: fontWeights.regular,
    fontSize: 16,
    lineHeight: '22px',
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    border: 'none',
    outline: 'none',
    backgroundColor: 'transparent',
    resize: multiline ? 'vertical' : 'none',
    textTransform: autoCapitalize === 'characters' ? 'uppercase' : undefined,
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && onSubmitEditing) {
      onSubmitEditing();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs + 2, ...style }}>
      <AppText variant="label" color={colors.inkMuted}>
        {label}
      </AppText>
      <div style={shellStyle}>
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 1,
            left: 1,
            right: 1,
            height: 6,
            borderTopLeftRadius: radius.sm - 1,
            borderTopRightRadius: radius.sm - 1,
            backgroundColor: alpha(colors.ink, 0.022),
            pointerEvents: 'none',
          }}
        />
        {multiline ? (
          <textarea
            value={value}
            onChange={(e) => onChangeText(e.target.value)}
            onFocus={(e) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            placeholder={placeholder}
            maxLength={maxLength}
            rows={numberOfLines}
            disabled={!editable}
            autoFocus={autoFocus}
            aria-label={accessibilityLabel ?? label}
            style={sharedInputStyle}
          />
        ) : (
          <input
            type={resolveInputType(keyboardType, secureTextEntry, inputType)}
            inputMode={
              inputMode ??
              (keyboardType === 'decimal-pad'
                ? 'decimal'
                : keyboardType === 'numeric' || keyboardType === 'number-pad'
                  ? 'numeric'
                  : keyboardType === 'phone-pad'
                    ? 'tel'
                    : keyboardType === 'email-address'
                      ? 'email'
                      : undefined)
            }
            value={value}
            onChange={(e) => onChangeText(e.target.value)}
            onFocus={(e) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            autoComplete={autoComplete}
            autoCapitalize={autoCapitalize}
            autoFocus={autoFocus}
            maxLength={maxLength}
            disabled={!editable}
            aria-label={accessibilityLabel ?? label}
            style={sharedInputStyle}
          />
        )}
        {rightSlot}
      </div>
      {error ? (
        <AppText variant="caption" color={colors.danger} aria-live="polite">
          {error}
        </AppText>
      ) : helper ? (
        <AppText variant="caption" color={colors.inkSubtle}>
          {helper}
        </AppText>
      ) : null}
    </div>
  );
}
