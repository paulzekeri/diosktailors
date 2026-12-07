import { CloseIcon, SearchIcon } from './icons';
import { colors, fontFamily, fontWeights, layout, radius, spacing } from '@/theme';

type Props = {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  accessibilityLabel?: string;
  onSubmitEditing?: () => void;
  autoFocus?: boolean;
};

/** Search bar for list screens. Debounce the value with `useDebouncedValue`. */
export function SearchField({
  value,
  onChangeText,
  placeholder = 'Search',
  accessibilityLabel = 'Search',
  onSubmitEditing,
  autoFocus,
}: Props) {
  return (
    <div
      style={{
        minHeight: layout.touchTarget + 4,
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingLeft: spacing.md,
        paddingRight: spacing.md,
        border: `1px solid ${colors.border}`,
        borderRadius: radius.md,
        backgroundColor: colors.surface,
      }}
    >
      <SearchIcon size={18} color={colors.inkSubtle} />
      <input
        type="search"
        value={value}
        onChange={(e) => onChangeText(e.target.value)}
        placeholder={placeholder}
        aria-label={accessibilityLabel}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && onSubmitEditing) onSubmitEditing();
        }}
        autoFocus={autoFocus}
        autoCorrect="off"
        autoCapitalize="none"
        style={{
          flex: 1,
          minHeight: layout.touchTarget,
          color: colors.ink,
          fontFamily: fontFamily.regular,
          fontWeight: fontWeights.regular,
          fontSize: 16,
          paddingTop: spacing.sm,
          paddingBottom: spacing.sm,
          border: 'none',
          outline: 'none',
          backgroundColor: 'transparent',
        }}
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onChangeText('')}
          style={{
            width: layout.touchTarget,
            height: layout.touchTarget,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: 0,
          }}
        >
          <CloseIcon size={18} color={colors.inkMuted} />
        </button>
      ) : null}
    </div>
  );
}
