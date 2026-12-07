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
 * "Which garment?" — The chooser behind Measure.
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
      <div
        className="no-scrollbar"
        style={{
          maxHeight: 420,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: spacing.xs,
        }}
      >
        {offered.map((category) => {
          const isTaken = taken.has(category.id);
          return (
            <button
              key={category.id}
              type="button"
              aria-label={`${category.name}, ${isTaken ? 'already taken, edit' : `${category.fields.length} fields, measure`}`}
              onClick={() => onSelect(category)}
              style={{
                minHeight: layout.touchTarget + 8,
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.md,
                paddingLeft: spacing.md,
                paddingRight: spacing.md,
                paddingTop: spacing.sm,
                paddingBottom: spacing.sm,
                borderRadius: radius.md,
                backgroundColor: colors.surfaceWell,
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                flexShrink: 0,
              }}
            >
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
                <AppText variant="label" weight="semiBold">
                  {category.name}
                </AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  {category.fields.length === 0
                    ? 'No fields yet — add your own'
                    : `${category.fields.length} fields`}
                  {category.gender === 'unisex' ? ' · every customer' : ''}
                </AppText>
              </div>
              {isTaken ? (
                <AppText variant="caption" weight="semiBold" color={colors.success}>
                  Taken
                </AppText>
              ) : null}
              <AppText variant="label" weight="semiBold" color={colors.primary}>
                {isTaken ? 'Edit' : 'Measure'}
              </AppText>
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}
