import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

import { appBackdrop } from '@/theme';

type Props = {
  /** `forest` is the brand-tinted dusk; `night` is the reference's indigo sky. */
  variant?: 'forest' | 'night';
};

/**
 * The standing backdrop behind every screen: a vertical sky gradient plus one
 * soft glow, echoing the client's paywall reference. Decorative only — it never
 * carries meaning and is hidden from screen readers.
 */
export function AppBackdrop({ variant = 'forest' }: Props) {
  const raw = useId();
  const id = `backdrop-${raw.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const sky = variant === 'night' ? appBackdrop.nightSky : appBackdrop.sky;
  const glow = variant === 'night' ? appBackdrop.nightGlow : appBackdrop.glow;

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      style={StyleSheet.absoluteFill}
    >
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
            {sky.map((stop) => (
              <Stop
                key={stop.offset}
                offset={stop.offset}
                stopColor={stop.color}
                stopOpacity={stop.opacity}
              />
            ))}
          </LinearGradient>
          <RadialGradient id={`${id}-glow`} cx="0.78" cy="0.04" r="0.72">
            <Stop offset="0" stopColor={glow.color} stopOpacity={glow.opacity} />
            <Stop offset="1" stopColor={glow.color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id}-sky)`} />
        <Rect width="100%" height="100%" fill={`url(#${id}-glow)`} />
      </Svg>
    </View>
  );
}
