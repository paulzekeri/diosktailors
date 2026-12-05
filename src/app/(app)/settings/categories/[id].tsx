import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { Sheet } from '@/components/ui/Sheet';
import { SkeletonList } from '@/components/ui/Skeleton';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { Wash } from '@/components/ui/Wash';
import {
  repositoryErrorCopy,
  toRepositoryError,
  type CategoryField,
  type FieldGroup,
} from '@/data';
import {
  FIELD_LABEL_MAX,
  archiveField,
  createField,
  duplicateLabel,
  moveField,
  orderedFields,
  renameField,
  setFieldRequired,
} from '@/features/categories/fields';
import { useArchiveCategory, useCategories, useSaveCategory } from '@/features/categories/queries';
import { goBack } from '@/lib/navigation';
import { colors, layout, radius, spacing } from '@/theme';

const GROUP_OPTIONS: ReadonlyArray<{ value: FieldGroup; label: string }> = [
  { value: 'upper', label: 'Upper' },
  { value: 'lower', label: 'Lower' },
  { value: 'length', label: 'Length' },
  { value: 'custom', label: 'Custom' },
];

/**
 * Screen 32 (Â§5) â€” one garment's fields (R2.2e). Standard garments open read-only;
 * a tailor's own can add, rename, reorder and archive fields. **Archiving never
 * deletes numbers**: the field leaves the form, the saved value stays.
 */
export default function CategoryEditorScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useToast();

  const categories = useCategories();
  const save = useSaveCategory();
  const archive = useArchiveCategory();
  const category = categories.data?.find((row) => row.id === id);
  const editable = category ? category.businessId !== null : false;

  const [adding, setAdding] = useState(false);
  const [label, setLabel] = useState('');
  const [group, setGroup] = useState<FieldGroup>('upper');
  const [required, setRequired] = useState(false);
  const [renaming, setRenaming] = useState<CategoryField | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [archiving, setArchiving] = useState<CategoryField | null>(null);
  const [confirmGarment, setConfirmGarment] = useState(false);

  function report(error: unknown) {
    toast.show({
      message: repositoryErrorCopy[toRepositoryError(error).code],
      tone: 'danger',
      duration: 6000,
    });
  }

  /** Every edit saves immediately — the garment is data, not a draft. */
  function persist(fields: CategoryField[], message: string) {
    if (!category) return;
    save.mutate(
      { ...category, fields },
      {
        onSuccess: () => toast.show({ message, tone: 'success' }),
        onError: report,
      },
    );
  }

  function addField() {
    if (!category) return;
    const trimmed = label.trim();
    if (!trimmed) {
      toast.show({ message: 'Give the field a name', tone: 'danger' });
      return;
    }
    if (duplicateLabel(category.fields, trimmed)) {
      toast.show({ message: `This garment already has "${trimmed}"`, tone: 'danger' });
      return;
    }

    const next = [
      ...category.fields,
      createField(category.fields, { label: trimmed, group, required }),
    ];
    setAdding(false);
    setLabel('');
    setRequired(false);
    persist(next, `${trimmed} added`);
  }

  function confirmRename() {
    if (!category || !renaming) return;
    const trimmed = renameValue.trim();
    if (!trimmed) {
      toast.show({ message: 'Give the field a name', tone: 'danger' });
      return;
    }
    if (duplicateLabel(category.fields, trimmed, renaming.id)) {
      toast.show({ message: `This garment already has "${trimmed}"`, tone: 'danger' });
      return;
    }
    persist(renameField(category.fields, renaming.id, trimmed), 'Field renamed');
    setRenaming(null);
  }

  function archiveConfirmed() {
    if (!category || !archiving) return;
    persist(archiveField(category.fields, archiving.id), `${archiving.label} archived`);
    setArchiving(null);
  }

  if (categories.isLoading) {
    return (
      <View
        style={[
          styles.page,
          { paddingTop: insets.top + spacing.xl, paddingHorizontal: layout.gutter },
        ]}
      >
        <Stack.Screen options={{ animation: 'slide_from_right' }} />
        <SkeletonList rows={4} />
      </View>
    );
  }

  if (!category) {
    return (
      <View
        style={[
          styles.page,
          { paddingTop: insets.top + spacing.xl, paddingHorizontal: layout.gutter },
        ]}
      >
        <Stack.Screen options={{ animation: 'slide_from_right' }} />
        <EmptyState
          title="Garment not found"
          description="It may have been archived. Go back to the list and pick another."
          actionLabel="Go back"
          onAction={() => goBack(router, '/settings/categories')}
        />
      </View>
    );
  }

  const fields = orderedFields(category.fields);

  return (
    <View style={styles.page}>
      <Stack.Screen options={{ animation: 'slide_from_right' }} />
      <Wash variant="screen" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.md, paddingBottom: spacing.xxl + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to garments"
          onPress={() => goBack(router, '/settings/categories')}
          hitSlop={10}
          style={styles.back}
        >
          <AppText variant="label" weight="semiBold" color={colors.primary}>
            â† Garments
          </AppText>
        </Pressable>

        <View style={styles.header}>
          <AppText variant="h1">{category.name}</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            {fields.length} {fields.length === 1 ? 'field' : 'fields'} Â·{' '}
            {editable ? 'yours â€” you can change it' : 'standard â€” maintained by DIOKS'}
          </AppText>
        </View>

        {fields.length === 0 ? (
          <EmptyState
            title="No fields yet"
            description={
              editable
                ? 'Add the measurements you take for this garment. The first six become required.'
                : 'This garment has no fields.'
            }
          />
        ) : (
          fields.map((field, index) => (
            <View key={field.id} style={styles.fieldRow}>
              <View style={styles.fieldCopy}>
                <AppText variant="label" weight="semiBold">
                  {field.label}
                  {field.required ? ' *' : ''}
                </AppText>
                <AppText variant="caption" color={colors.inkSubtle}>
                  {field.group}
                  {field.archivedAt ? ' Â· archived' : ''}
                </AppText>
              </View>

              {editable ? (
                <View style={styles.fieldActions}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Move ${field.label} up`}
                    disabled={index === 0}
                    onPress={() => persist(moveField(category.fields, field.id, -1), 'Field moved')}
                    hitSlop={6}
                    style={styles.action}
                  >
                    <AppText variant="label" color={index === 0 ? colors.inkSubtle : colors.primary}>
                      â†‘
                    </AppText>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Move ${field.label} down`}
                    disabled={index === fields.length - 1}
                    onPress={() => persist(moveField(category.fields, field.id, 1), 'Field moved')}
                    hitSlop={6}
                    style={styles.action}
                  >
                    <AppText
                      variant="label"
                      color={index === fields.length - 1 ? colors.inkSubtle : colors.primary}
                    >
                      â†“
                    </AppText>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Rename ${field.label}`}
                    onPress={() => {
                      setRenaming(field);
                      setRenameValue(field.label);
                    }}
                    hitSlop={6}
                    style={styles.action}
                  >
                    <AppText variant="caption" weight="semiBold" color={colors.primary}>
                      Rename
                    </AppText>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Archive ${field.label}`}
                    onPress={() => setArchiving(field)}
                    hitSlop={6}
                    style={styles.action}
                  >
                    <AppText variant="caption" weight="semiBold" color={colors.danger}>
                      Archive
                    </AppText>
                  </Pressable>
                </View>
              ) : null}
            </View>
          ))
        )}

        {editable ? (
          <>
            <Button label="Add a field" onPress={() => setAdding(true)} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Archive ${category.name}`}
              onPress={() => setConfirmGarment(true)}
              hitSlop={8}
              style={styles.archiveGarment}
            >
              <AppText variant="caption" color={colors.danger}>
                Archive this garment
              </AppText>
            </Pressable>
          </>
        ) : (
          <AppText variant="caption" color={colors.inkSubtle}>
            Need different wording or extra fields? Add your own garment with the fields you use.
          </AppText>
        )}
      </ScrollView>

      <Sheet
        visible={adding}
        onClose={() => setAdding(false)}
        title="Add a field"
        subtitle="What do you measure, and where on the body?"
        footer={
          <>
            <Button label="Add field" onPress={addField} />
            <Button label="Cancel" variant="secondary" onPress={() => setAdding(false)} />
          </>
        }
      >
        <View style={styles.sheetBody}>
          <TextField
            label="Field name"
            value={label}
            onChangeText={setLabel}
            placeholder="Collar stand"
            autoCapitalize="words"
            maxLength={FIELD_LABEL_MAX}
          />
          <AppText variant="label">Group</AppText>
          <SegmentedTabs
            accessibilityLabel="Field group"
            value={group}
            onChange={setGroup}
            options={GROUP_OPTIONS}
          />
          <Checkbox
            checked={required}
            onChange={setRequired}
            label="Required before saving"
          />
        </View>
      </Sheet>

      <Sheet
        visible={renaming !== null}
        onClose={() => setRenaming(null)}
        title={`Rename ${renaming?.label ?? 'field'}`}
        subtitle="The saved numbers stay attached â€” only the wording changes."
        footer={
          <>
            <Button label="Save name" onPress={confirmRename} />
            <Button label="Cancel" variant="secondary" onPress={() => setRenaming(null)} />
          </>
        }
      >
        <TextField
          label="Field name"
          value={renameValue}
          onChangeText={setRenameValue}
          autoCapitalize="words"
          maxLength={FIELD_LABEL_MAX}
        />
      </Sheet>

      <ConfirmDialog
        visible={archiving !== null}
        title={`Archive ${archiving?.label ?? 'field'}?`}
        message="It leaves the form, and the numbers already recorded stay on the customer."
        confirmLabel="Archive field"
        destructive
        loading={save.isPending}
        onConfirm={archiveConfirmed}
        onCancel={() => setArchiving(null)}
      />

      <ConfirmDialog
        visible={confirmGarment}
        title={`Archive ${category.name}?`}
        message="The garment leaves the picker. Customers' saved numbers for it are kept."
        confirmLabel="Archive garment"
        destructive
        loading={archive.isPending}
        onConfirm={() =>
          archive.mutate(category.id, {
            onSuccess: () => {
              setConfirmGarment(false);
              toast.show({ message: `${category.name} archived`, tone: 'success' });
              goBack(router, '/settings/categories');
            },
            onError: report,
          })
        }
        onCancel={() => setConfirmGarment(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: layout.gutter, gap: spacing.sm },
  back: { minHeight: layout.touchTarget, justifyContent: 'center', alignSelf: 'flex-start' },
  header: { gap: spacing.xs, marginBottom: spacing.sm },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: layout.touchTarget + 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  fieldCopy: { flex: 1, gap: 2 },
  fieldActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  action: { minWidth: 28, minHeight: layout.touchTarget, justifyContent: 'center' },
  archiveGarment: { minHeight: layout.touchTarget, justifyContent: 'center' },
  sheetBody: { gap: spacing.md },
});
