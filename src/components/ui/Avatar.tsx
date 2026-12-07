import { AppText } from './AppText';
import { alpha, colors, radius, shadows } from '@/theme';

const SIZES = { sm: 32, md: 40, lg: 56, xl: 96 } as const;

function initialsOf(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

type Props = {
  name: string;
  uri?: string;
  size?: keyof typeof SIZES;
  /** Highlight ring used for "due today" customers. */
  ring?: boolean;
};

export function Avatar({ name, uri, size = 'md', ring = false }: Props) {
  const px = SIZES[size];
  const outerPx = px + (ring ? 6 : 0);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        width: outerPx,
        height: outerPx,
        borderRadius: radius.full,
        ...(size !== 'sm' ? shadows.ambient : undefined),
        ...(ring
          ? {
              border: `2px solid ${colors.warning}`,
              backgroundColor: colors.surface,
            }
          : undefined),
      }}
    >
      {uri ? (
        <img
          src={uri}
          alt={name}
          style={{
            width: px,
            height: px,
            borderRadius: radius.full,
            border: `1px solid ${colors.highlight}`,
            objectFit: 'cover',
            display: 'block',
          }}
        />
      ) : (
        <div
          aria-label={name}
          style={{
            position: 'relative',
            width: px,
            height: px,
            borderRadius: radius.full,
            backgroundColor: colors.primarySoft,
            border: `1px solid ${alpha(colors.primary, 0.14)}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: radius.full,
              border: '1px solid rgba(255,255,255,0.6)',
              pointerEvents: 'none',
            }}
          />
          <AppText
            variant={size === 'xl' ? 'h1' : size === 'lg' ? 'h3' : 'label'}
            weight="semiBold"
            color={colors.primary}
          >
            {initialsOf(name)}
          </AppText>
        </div>
      )}
    </div>
  );
}
