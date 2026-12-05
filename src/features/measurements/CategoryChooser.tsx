import { ScrollView, StyleSheet, Pressable, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Sheet } from '@/components/ui/Sheet';
import { categoriesForGender, type Category, type Gender } from '@/data';
import { colors, layout, radius, spacing } from '@/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  categories: ReadonlyArray<Category>;
  /** Filters the list: the customer's own gender plus every unisex garment. */
  gender?: Gender;
  /** Garments this customer already has numbers for. */
  takenCategoryIds?: ReadonlyArray<string>;
  onSelect: (category: Category) => void;
};

/**
 * Screen 45 (§5.2a) — "Which garment?" The chooser behind **Measure**. Garments are
 * data, so this list is whatever the catalogue holds: standard rows plus the
 * tailor's own, filtered by the customer's gender (R2.2 spec §1).
 */
export function CategoryChooser({ visible, onClose, categories, gender, takenCategoryIds = [], onSelect }: Props) {
  const offered = categoriesForGender(categories, gender);
  const taken = new Set(takenCategoryIds);

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Which garment?"
      subtitle="Fields follow the garment, so you only fill what you sew."
    >
      <ScrollView style={styles.list} contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
        {offered.map((category) => (
          <Pressable
            key={category.id}
            accessibilityRole="button"
            accessibilityLabel={`${category.name}, ${taken.has(category.id) ? 'already taken' : `${category.fields.length} fields`}. Measure`}
            onPress={() => onSelect(category)}
            style={styles.row}
          >
            <View style={styles.rowCopy}>
              <AppText variant="label" weight="semiBold">
                {category.name}
              </AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                {category.fields.length === 0
                  ? 'No fields yet — add your own'
                  : `${category.fields.length} fields`}
                {category.gender === 'unisex' ? ' · every customer' : ''}
              </AppText>
            </View>
            {taken.has(category.id) ? (
              <AppText variant="caption" weight="semiBold" color={colors.success}>
                Taken
              </AppText>
            ) : null}
            <AppText variant="label" weight="semiBold" color={colors.primary}>
              Measure
            </AppText>
          </Pressable>
        ))}
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: { maxHeight: 420 },
  listContent: { gap: spacing.xs },
  row: {
    minHeight: layout.touchTarget + 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceWell,
  },
  rowCopy: { flex: 1, gap: 2 },
});
