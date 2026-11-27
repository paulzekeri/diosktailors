import { Image } from 'expo-image';
import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { colors } from '@/theme';

/** Bundled asset — `require` so Metro resolves it without an extra module declaration. */
const heroPhoto = require('../../../assets/images/hero-tailoring.jpg');

type Props = {
  /** Photo band height below the safe area (reference: 355px). */
  height?: number;
};

/**
 * The landing hero photo, blended into the ivory canvas exactly like the client
 * reference: a left-to-right ivory wash so the headline sits on clean paper, and
 * a bottom fade so the photo dissolves into the page (`hero-bg-photo` in
 * `C:\diosktest\index.html`, reproduced with react-native-svg gradients because
 * React Native has no CSS `background-image` stacking).
 *
 * Decorative only — hidden from screen readers, never pressable.
 */
export function HeroBackdrop({ height = 355 }: Props) {
  const insets = useSafeAreaInsets();
  const raw = useId();
  const id = `hero-${raw.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      style={[styles.layer, { height: height + insets.top }]}
    >
      <Image
        source={heroPhoto}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        contentPosition="right"
        alt=""
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />

      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={`${id}-h`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={colors.canvas} stopOpacity={1} />
            <Stop offset="0.42" stopColor={colors.canvas} stopOpacity={0.96} />
            <Stop offset="0.72" stopColor={colors.canvas} stopOpacity={0.35} />
            <Stop offset="1" stopColor={colors.canvas} stopOpacity={0} />
          </LinearGradient>
          <LinearGradient id={`${id}-v`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.canvas} stopOpacity={0.12} />
            <Stop offset="0.42" stopColor={colors.canvas} stopOpacity={0.2} />
            <Stop offset="0.7" stopColor={colors.canvas} stopOpacity={0.85} />
            <Stop offset="1" stopColor={colors.canvas} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id}-h)`} />
        <Rect width="100%" height="100%" fill={`url(#${id}-v)`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
  },
});
