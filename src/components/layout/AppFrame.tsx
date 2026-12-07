import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';

import { Wash } from '@/components/ui/Wash';
import { colors, layout, radius, shadows, spacing } from '@/theme';

function useWindowSize() {
  const [size, setSize] = useState(() =>
    typeof window === 'undefined'
      ? { width: 430, height: 860 }
      : { width: window.innerWidth, height: window.innerHeight },
  );

  useEffect(() => {
    const onResize = () => setSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return size;
}

/**
 * The phone-only shell (design contract §4.4).
 * - phones: full-bleed, 100% width, max 430px
 * - desktop/tablet web: centred device frame on a warm backdrop
 * No screen may exceed `layout.maxWidth`.
 */
export function AppFrame({ children }: { children: ReactNode }) {
  const { width, height } = useWindowSize();
  const framed = width >= layout.desktopBreakpoint;
  const frameHeight = Math.max(540, Math.min(height - spacing.massive, layout.frameMaxHeight));

  const pageStyle: CSSProperties = {
    position: 'relative',
    width: '100%',
    minHeight: '100%',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: framed ? colors.backdrop : colors.canvas,
    alignItems: framed ? 'center' : undefined,
    justifyContent: framed ? 'center' : undefined,
    overflow: 'hidden',
  };

  const appStyle: CSSProperties = {
    position: 'relative',
    width: '100%',
    maxWidth: layout.maxWidth,
    marginLeft: 'auto',
    marginRight: 'auto',
    backgroundColor: colors.canvas,
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    ...(framed
      ? {
          height: frameHeight,
          borderRadius: radius.frame,
          border: `1px solid ${colors.frameBorder}`,
          borderTopColor: colors.highlight,
          ...shadows.e2,
        }
      : {
          flex: 1,
          height: '100%',
        }),
  };

  return (
    <div style={pageStyle}>
      {framed ? <Wash variant="backdrop" /> : null}
      <div style={appStyle}>{children}</div>
    </div>
  );
}
