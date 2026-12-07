import { AppText } from './AppText';
import { colors, radius, spacing } from '@/theme';

export function Stepper({ step, total = 4 }: { step: number; total?: number }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs + 2 }}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'row',
          gap: spacing.xs,
          padding: 3,
          borderRadius: radius.full,
          backgroundColor: colors.surfaceMuted,
          border: `1px solid ${colors.hairline}`,
        }}
      >
        {Array.from({ length: total }).map((_, index) => {
          const done = index < step;
          return (
            <div
              key={index}
              style={{
                position: 'relative',
                flex: 1,
                height: 5,
                borderRadius: radius.full,
                backgroundColor: done ? colors.primary : colors.border,
                overflow: 'hidden',
              }}
            >
              {done ? (
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: 1,
                    backgroundColor: 'rgba(255,255,255,0.3)',
                    pointerEvents: 'none',
                  }}
                />
              ) : null}
            </div>
          );
        })}
      </div>
      <AppText variant="caption" color={colors.inkMuted}>
        Step {step} of {total}
      </AppText>
    </div>
  );
}
