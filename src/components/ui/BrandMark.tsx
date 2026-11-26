import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { colors, shadows } from '@/theme';

type Props = {
  size?: number;
  /** Announced by screen readers; the mark itself is a single image node. */
  label?: string;
  /** Soft green lift behind the frame. */
  elevated?: boolean;
};

/**
 * The DIOKS emblem — the client's own artwork (26 Nov 2026): a rounded green
 * frame around a serif D, two leaves, a dressmaker's mannequin and a measuring
 * tape with tick marks.
 *
 * Paths are taken from the client reference (`C:\diosktest\index.html`) so the
 * in-app mark is the same drawing as the brand sheet. `assets/brand/mark.svg`
 * mirrors this file exactly and is the source for every raster icon
 * (`npm run brand:icons`).
 */
export function BrandMark({ size = 44, label = 'DIOKS', elevated = true }: Props) {
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={label}
      style={[styles.shell, { width: size, height: size }, elevated && shadows.brandSoft]}
    >
      <Svg width={size} height={size} viewBox="0 0 120 120">
        <Rect
          x={6}
          y={6}
          width={108}
          height={108}
          rx={24}
          stroke={colors.primary}
          strokeWidth={5.5}
          fill={colors.surface}
        />

        {/* serif D */}
        <Path
          d="M27 25H63C85.5 25 101 39.5 101 60.5C101 81.5 85.5 96 63 96H27V91.5C32.5 91.5 35 89 35 83V38C35 32 32.5 29.5 27 29.5V25ZM47.5 31V89.5H61.5C77.5 89.5 87.5 78.2 87.5 60.5C87.5 42.8 77.5 31 61.5 31H47.5Z"
          fill={colors.primary}
        />

        {/* leaves, with white veins */}
        <Path
          d="M36 62C25 59 18 50 17 40C27 41 35 47 38 58C38.5 60 37.5 62.4 36 62Z"
          fill={colors.primary}
        />
        <Path
          d="M20 43C26 48 31 54 36 61"
          stroke={colors.surface}
          strokeWidth={1.4}
          strokeLinecap="round"
        />
        <Path
          d="M40 61C41 50 48 44 58 44C57 53 51 60 42 62C40.5 62.3 39.8 61.8 40 61Z"
          fill={colors.primary}
        />
        <Path
          d="M55 46C50 51 45 56 41 61"
          stroke={colors.surface}
          strokeWidth={1.4}
          strokeLinecap="round"
        />

        {/* dressmaker's mannequin */}
        <Circle cx={71.5} cy={39.5} r={2.3} fill={colors.primary} />
        <Path
          d="M68.5 43H74.5L75.2 46.5C78.5 48 82.5 49.5 82.5 52C82.5 54 80.2 57.5 79 60.5C78 63 77.8 65.5 79.2 68.5C81 72.5 82.5 77 81.2 81.5C79.8 85.8 75.5 88 71.5 88C67.5 88 63.2 85.8 61.8 81.5C60.5 77 62 72.5 63.8 68.5C65.2 65.5 65 63 64 60.5C62.8 57.5 60.5 54 60.5 52C60.5 49.5 64.5 48 67.8 46.5L68.5 43Z"
          fill={colors.primary}
        />

        {/* measuring tape wrapped around the mannequin */}
        <Path
          d="M34 61C44 68 58 67 82.5 54.5L82.2 59.5C58 72 42 72 32 63.5L34 61Z"
          fill={colors.primary}
        />
        <Path
          d="M62.5 66.5C69 65 76 61.5 81.5 57.5"
          stroke={colors.surface}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
        <Path
          d="M60.8 78.5C67.5 77.5 75.5 74.2 81.5 70"
          stroke={colors.surface}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
        <Path
          d="M67 64V66.5M71.5 62.2V64.7M76 60V62.5M65.5 76.5V79M70.5 75V77.5M75.5 72.8V75.3"
          stroke={colors.primary}
          strokeWidth={1.2}
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent' },
});
