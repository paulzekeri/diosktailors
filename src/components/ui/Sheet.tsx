import { useEffect, type ReactNode } from 'react';

import { AppText } from './AppText';
import { CloseIcon } from './icons';
import { alpha, colors, layout, radius, shadows, spacing } from '@/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children?: ReactNode;
  footer?: ReactNode;
  /** Unsaved-changes guard: pass `false` while a save is in flight. */
  dismissable?: boolean;
};

/**
 * Bottom sheet for create flows and confirmations.
 * Constrained to the 430px phone shell so modals stay centered inside desktop frames too.
 */
export function Sheet({ visible, onClose, title, subtitle, children, footer, dismissable = true }: Props) {
  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && dismissable) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible, dismissable, onClose]);

  if (!visible) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-end',
        alignItems: 'center',
      }}
    >
      <div
        role="button"
        aria-label="Close"
        tabIndex={-1}
        onClick={() => {
          if (dismissable) onClose();
        }}
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: alpha(colors.ink, 0.35),
        }}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={title ?? 'Dialog'}
        style={{
          position: 'relative',
          zIndex: 51,
          width: '100%',
          maxWidth: layout.maxWidth,
          maxHeight: '88vh',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: colors.surface,
          borderTopLeftRadius: radius.xl,
          borderTopRightRadius: radius.xl,
          border: `1px solid ${colors.border}`,
          borderBottom: 'none',
          paddingTop: spacing.sm,
          paddingLeft: spacing.lg,
          paddingRight: spacing.lg,
          paddingBottom: `calc(${spacing.lg}px + env(safe-area-inset-bottom, 0px))`,
          gap: spacing.lg,
          overflowY: 'auto',
          ...shadows.e3,
        }}
      >
        <div
          aria-hidden="true"
          style={{
            alignSelf: 'center',
            width: 40,
            height: 4,
            flexShrink: 0,
            borderRadius: radius.full,
            backgroundColor: colors.borderStrong,
          }}
        />

        {title ? (
          <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md }}>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
              <AppText variant="h3">{title}</AppText>
              {subtitle ? (
                <AppText variant="body" color={colors.inkMuted}>
                  {subtitle}
                </AppText>
              ) : null}
            </div>
            <button
              type="button"
              aria-label="Close"
              disabled={!dismissable}
              onClick={onClose}
              style={{
                width: 32,
                height: 32,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: radius.full,
                backgroundColor: colors.surfaceMuted,
                border: 'none',
                cursor: dismissable ? 'pointer' : 'not-allowed',
                flexShrink: 0,
              }}
            >
              <CloseIcon size={18} color={colors.inkMuted} />
            </button>
          </div>
        ) : null}

        {children}

        {footer ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>{footer}</div>
        ) : null}
      </div>
    </div>
  );
}
