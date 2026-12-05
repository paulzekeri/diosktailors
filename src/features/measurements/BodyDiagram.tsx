import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Line, Rect, Text as SvgText } from 'react-native-svg';

import { AppText } from '@/components/ui/AppText';
import { Sheet } from '@/components/ui/Sheet';
import type { Category, CategoryField } from '@/data';
import { colors, layout, radius, spacing } from '@/theme';

/**
 * Screen 46 (§5.2a) — the **body diagram** (R2.2f).
 *
 * A front figure drawn in SVG, with one hotspot per `bodyAnchor` that the chosen
 * garment actually uses: a trouser garment lights the lower body, a gown the whole
 * front. Tapping a hotspot (or the list beside it) jumps to that field, so a tailor
 * who is unsure where "under bust" sits can see it instead of guessing.
 */
type Props = {
  visible: boolean;
  onClose: () => void;
  category: Category;
  onSelect: (fieldId: string) => void;
};

/** Hotspot positions on the 200×340 front figure, keyed by `bodyAnchor`. */
const ANCHORS: Record<string, { x: number; y: number }> = {
  head: { x: 100, y: 30 },
  neck: { x: 100, y: 62 },
  shoulder: { x: 66, y: 80 },
  chest: { x: 100, y: 100 },
  bust: { x: 100, y: 112 },
  under_bust: { x: 100, y: 126 },
  waist: { x: 100, y: 146 },
  hip: { x: 100, y: 168 },
  crotch: { x: 100, y: 186 },
  thigh: { x: 84, y: 212 },
  knee: { x: 82, y: 248 },
  ankle: { x: 80, y: 318 },
  bicep: { x: 54, y: 112 },
  wrist: { x: 42, y: 168 },
  sleeve: { x: 56, y: 140 },
  torso_length: { x: 128, y: 132 },
  full_length: { x: 132, y: 200 },
  skirt_length: { x: 68, y: 224 },
  leg_length: { x: 120, y: 268 },
  inseam: { x: 100, y: 232 },
  back_length: { x: 148, y: 120 },
  front_length: { x: 152, y: 150 },
};

export function BodyDiagram({ visible, onClose, category, onSelect }: Props) {
  const fields = [...category.fields]
    .filter((field) => !field.archivedAt)
    .sort((a, b) => a.order - b.order);

  const anchored = fields
    .map((field) => ({ field, anchor: ANCHORS[field.bodyAnchor ?? field.id] }))
    .filter((entry): entry is { field: CategoryField; anchor: { x: number; y: number } } =>
      Boolean(entry.anchor),
    );

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Where to measure"
      subtitle={`${category.name} · tap a point or a name`}
    >
      <View style={styles.figure}>
        <Svg width={200} height={340} viewBox="0 0 200 340">
          <Ellipse cx={100} cy={30} rx={20} ry={24} fill={colors.primaryTint} stroke={colors.primary} />
          <Rect x={92} y={52} width={16} height={12} fill={colors.primaryTint} stroke={colors.primary} />
          <Rect
            x={62}
            y={64}
            width={76}
            height={128}
            rx={16}
            fill={colors.primaryTint}
            stroke={colors.primary}
          />
          <Line x1={62} y1={80} x2={44} y2={168} stroke={colors.primary} strokeWidth={10} strokeLinecap="round" />
          <Line x1={138} y1={80} x2={156} y2={168} stroke={colors.primary} strokeWidth={10} strokeLinecap="round" />
          <Line x1={86} y1={192} x2={80} y2={322} stroke={colors.primary} strokeWidth={12} strokeLinecap="round" />
          <Line x1={114} y1={192} x2={120} y2={322} stroke={colors.primary} strokeWidth={12} strokeLinecap="round" />

          {anchored.map(({ field, anchor }) => (
            <Circle
              key={field.id}
              cx={anchor.x}
              cy={anchor.y}
              r={7}
              fill={colors.surface}
              stroke={colors.primaryDeep}
              strokeWidth={2}
            />
          ))}
          <SvgText x={100} y={336} fontSize={0} fill={colors.inkMuted}>
            {category.name}
          </SvgText>
        </Svg>
      </View>

      <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
        {fields.map((field) => (
          <Pressable
            key={field.id}
            accessibilityRole="button"
            accessibilityLabel={`Go to ${field.label}`}
            onPress={() => {
              onSelect(field.id);
              onClose();
            }}
            style={styles.row}
          >
            <AppText variant="label">{field.label}</AppText>
            <AppText variant="caption" color={colors.inkSubtle}>
              {field.hint ?? field.group}
            </AppText>
          </Pressable>
        ))}
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  figure: { alignItems: 'center' },
  list: { maxHeight: 220 },
  listContent: { gap: 2 },
  row: {
    minHeight: layout.touchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
  },
});
