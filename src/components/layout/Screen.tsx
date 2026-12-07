import type { CSSProperties, ReactNode } from 'react';

import { Wash } from '@/components/ui/Wash';
import { layout, spacing } from '@/theme';

type Props = {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  /** Extra space below the content (e.g. tab bar height on tab screens). */
  bottomPadding?: number;
  contentStyle?: CSSProperties;
  /** Decorative top wash: `soft` everywhere, `hero` on landing/auth, `none` for dense screens. */
  ambience?: 'soft' | 'hero' | 'none';
};

export function Screen({
  children,
  scroll = true,
  padded = true,
  bottomPadding,
  contentStyle,
  ambience = 'soft',
}: Props) {
  const pad = bottomPadding ?? spacing.xxl;

  const innerStyle: CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    paddingTop: 'env(safe-area-inset-top, 0px)',
    paddingBottom: `calc(${pad}px + env(safe-area-inset-bottom, 0px))`,
    paddingLeft: padded ? layout.gutter : 0,
    paddingRight: padded ? layout.gutter : 0,
    minHeight: '100%',
    ...contentStyle,
  };

  const content = scroll ? (
    <div
      className="no-scrollbar"
      style={{
        position: 'relative',
        flex: 1,
        overflowY: 'auto',
        overflowX: 'hidden',
        WebkitOverflowScrolling: 'touch',
      }}
    >
      <div style={innerStyle}>{children}</div>
    </div>
  ) : (
    <div
      style={{
        position: 'relative',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        ...innerStyle,
      }}
    >
      {children}
    </div>
  );

  if (ambience === 'none') return content;

  return (
    <div
      style={{
        position: 'relative',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0,
        height: '100%',
        overflow: 'hidden',
      }}
    >
      <Wash variant={ambience === 'hero' ? 'hero' : 'screen'} />
      {content}
    </div>
  );
}

export const screenGutter = (width: number) =>
  width <= layout.smallPhoneWidth ? layout.gutterSmall : layout.gutter;
