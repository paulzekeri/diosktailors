import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { AppText } from './AppText';
import { colors, layout, radius, shadows, spacing } from '@/theme';

export type ToastTone = 'default' | 'success' | 'danger';

export interface ToastOptions {
  message: string;
  /** Optional one-tap follow-up, e.g. "Archive" after marking delivered. */
  actionLabel?: string;
  onAction?: () => void;
  tone?: ToastTone;
  /** Auto-dismiss delay in ms; `0` keeps the toast until dismissed. */
  duration?: number;
}

interface ToastApi {
  show: (options: ToastOptions) => void;
  hide: () => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (!api) throw new Error('useToast must be used inside <ToastProvider>');
  return api;
}

const TONES: Record<ToastTone, string> = {
  default: colors.toastBg,
  success: colors.toastSuccess,
  danger: colors.dangerSolid,
};

const FADE_MS = 180;

/**
 * Single-slot toast host. Mount once inside `AppFrame` so it is clipped to the
 * phone shell and clears the tab bar.
 */
export function ToastProvider({ children, bottomOffset }: { children: ReactNode; bottomOffset?: number }) {
  const [toast, setToast] = useState<ToastOptions | null>(null);
  const [visible, setVisible] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fadeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    if (fadeTimer.current) {
      clearTimeout(fadeTimer.current);
      fadeTimer.current = null;
    }
  }, []);

  const hide = useCallback(() => {
    clearTimers();
    setVisible(false);
    fadeTimer.current = setTimeout(() => {
      setToast(null);
    }, FADE_MS);
  }, [clearTimers]);

  const show = useCallback(
    (next: ToastOptions) => {
      clearTimers();
      setToast(next);
      requestAnimationFrame(() => setVisible(true));
      if (next.duration !== 0) {
        timer.current = setTimeout(hide, next.duration ?? 4200);
      }
    },
    [clearTimers, hide],
  );

  useEffect(() => clearTimers, [clearTimers]);

  const api = useMemo(() => ({ show, hide }), [show, hide]);
  const offset = bottomOffset ?? layout.tabBarHeight + spacing.huge;

  return (
    <ToastContext.Provider value={api}>
      {children}
      {toast ? (
        <div
          role="alert"
          aria-live="polite"
          style={{
            position: 'absolute',
            left: spacing.md,
            right: spacing.md,
            bottom: `calc(${offset}px + env(safe-area-inset-bottom, 0px))`,
            zIndex: 60,
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            paddingTop: spacing.md,
            paddingBottom: spacing.md,
            paddingLeft: spacing.lg,
            paddingRight: spacing.lg,
            borderRadius: radius.md,
            backgroundColor: TONES[toast.tone ?? 'default'],
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(12px)',
            transition: `opacity ${FADE_MS}ms ease, transform ${FADE_MS}ms ease`,
            pointerEvents: 'auto',
            ...shadows.e3,
          }}
        >
          <AppText variant="body" color={colors.white} style={{ flex: 1 }}>
            {toast.message}
          </AppText>
          {toast.actionLabel ? (
            <button
              type="button"
              aria-label={toast.actionLabel}
              onClick={() => {
                hide();
                toast.onAction?.();
              }}
              style={{
                paddingTop: spacing.xs,
                paddingBottom: spacing.xs,
                background: 'none',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <AppText variant="label" weight="semiBold" color={colors.gold}>
                {toast.actionLabel}
              </AppText>
            </button>
          ) : (
            <button
              type="button"
              aria-label="Dismiss"
              onClick={hide}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
              }}
            >
              <AppText variant="label" color={colors.white}>
                Close
              </AppText>
            </button>
          )}
        </div>
      ) : null}
    </ToastContext.Provider>
  );
}
