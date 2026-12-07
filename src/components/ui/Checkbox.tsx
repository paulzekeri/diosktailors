import { AppText } from './AppText';
import { colors, radius, spacing } from '@/theme';

type Props = {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  error?: string;
};

export function Checkbox({ checked, onChange, label, error }: Props) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        style={{
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: spacing.md,
          minHeight: 44,
          background: 'none',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
          textAlign: 'left',
        }}
      >
        <span
          style={{
            width: 22,
            height: 22,
            borderRadius: radius.xs - 2,
            border: `1.5px solid ${checked ? colors.primary : colors.borderStrong}`,
            backgroundColor: checked ? colors.primary : colors.surface,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: 1,
            flexShrink: 0,
          }}
        >
          {checked ? (
            <AppText variant="caption" weight="bold" color={colors.white}>
              ✓
            </AppText>
          ) : null}
        </span>
        <AppText variant="caption" color={colors.inkMuted} style={{ flex: 1, paddingTop: 2 }}>
          {label}
        </AppText>
      </button>
      {error ? (
        <AppText variant="caption" color={colors.danger} aria-live="polite">
          {error}
        </AppText>
      ) : null}
    </div>
  );
}
