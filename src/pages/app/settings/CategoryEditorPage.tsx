import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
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

export function CategoryEditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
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
      <Screen contentStyle={{ paddingTop: spacing.xl }}>
        <SkeletonList rows={4} />
      </Screen>
    );
  }

  if (!category) {
    return (
      <Screen contentStyle={{ paddingTop: spacing.xl }}>
        <EmptyState
          title="Garment not found"
          description="It may have been archived. Go back to the list and pick another."
          actionLabel="Go back"
          onAction={() => goBack(navigate, '/settings/categories')}
        />
      </Screen>
    );
  }

  const fields = orderedFields(category.fields);

  return (
    <div style={{ position: 'relative', flex: 1, height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Screen contentStyle={{ paddingTop: spacing.md, gap: spacing.sm }} bottomPadding={spacing.xxl}>
        <button
          type="button"
          aria-label="Back to garments"
          onClick={() => goBack(navigate, '/settings/categories')}
          style={{
            minHeight: layout.touchTarget,
            display: 'inline-flex',
            alignItems: 'center',
            alignSelf: 'flex-start',
            background: 'none',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
          }}
        >
          <AppText variant="label" weight="semiBold" color={colors.primary}>
            ← Garments
          </AppText>
        </button>

        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs, marginBottom: spacing.sm }}>
          <AppText variant="h1">{category.name}</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            {fields.length} {fields.length === 1 ? 'field' : 'fields'} ·{' '}
            {editable ? 'yours — you can change it' : 'standard — maintained by DIOKS'}
          </AppText>
        </div>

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
            <div
              key={field.id}
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.sm,
                minHeight: layout.touchTarget + 8,
                paddingLeft: spacing.md,
                paddingRight: spacing.md,
                paddingTop: spacing.sm,
                paddingBottom: spacing.sm,
                borderRadius: radius.md,
                backgroundColor: colors.surface,
                border: `1px solid ${colors.border}`,
              }}
            >
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
                <AppText variant="label" weight="semiBold">
                  {field.label}
                  {field.required ? ' *' : ''}
                </AppText>
                <AppText variant="caption" color={colors.inkSubtle}>
                  {field.group}
                  {field.archivedAt ? ' · archived' : ''}
                </AppText>
              </div>

              {editable ? (
                <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                  <button
                    type="button"
                    aria-label={`Move ${field.label} up`}
                    disabled={index === 0}
                    onClick={() => persist(moveField(category.fields, field.id, -1), 'Field moved')}
                    style={{
                      minWidth: 28,
                      minHeight: layout.touchTarget,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      cursor: index === 0 ? 'default' : 'pointer',
                    }}
                  >
                    <AppText variant="label" color={index === 0 ? colors.inkSubtle : colors.primary}>
                      ↑
                    </AppText>
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${field.label} down`}
                    disabled={index === fields.length - 1}
                    onClick={() => persist(moveField(category.fields, field.id, 1), 'Field moved')}
                    style={{
                      minWidth: 28,
                      minHeight: layout.touchTarget,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      cursor: index === fields.length - 1 ? 'default' : 'pointer',
                    }}
                  >
                    <AppText
                      variant="label"
                      color={index === fields.length - 1 ? colors.inkSubtle : colors.primary}
                    >
                      ↓
                    </AppText>
                  </button>
                  <button
                    type="button"
                    aria-label={`Rename ${field.label}`}
                    onClick={() => {
                      setRenaming(field);
                      setRenameValue(field.label);
                    }}
                    style={{
                      minWidth: 28,
                      minHeight: layout.touchTarget,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                    }}
                  >
                    <AppText variant="caption" weight="semiBold" color={colors.primary}>
                      Rename
                    </AppText>
                  </button>
                  <button
                    type="button"
                    aria-label={`Archive ${field.label}`}
                    onClick={() => setArchiving(field)}
                    style={{
                      minWidth: 28,
                      minHeight: layout.touchTarget,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                    }}
                  >
                    <AppText variant="caption" weight="semiBold" color={colors.danger}>
                      Archive
                    </AppText>
                  </button>
                </div>
              ) : null}
            </div>
          ))
        )}

        {editable ? (
          <>
            <div style={{ marginTop: spacing.sm }}>
              <Button label="Add a field" onPress={() => setAdding(true)} />
            </div>
            <button
              type="button"
              aria-label={`Archive ${category.name}`}
              onClick={() => setConfirmGarment(true)}
              style={{
                minHeight: layout.touchTarget,
                display: 'inline-flex',
                alignItems: 'center',
                alignSelf: 'flex-start',
                background: 'none',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
              }}
            >
              <AppText variant="caption" color={colors.danger}>
                Archive this garment
              </AppText>
            </button>
          </>
        ) : (
          <AppText variant="caption" color={colors.inkSubtle}>
            Need different wording or extra fields? Add your own garment with the fields you use.
          </AppText>
        )}
      </Screen>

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
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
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
        </div>
      </Sheet>

      <Sheet
        visible={renaming !== null}
        onClose={() => setRenaming(null)}
        title={`Rename ${renaming?.label ?? 'field'}`}
        subtitle="The saved numbers stay attached — only the wording changes."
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
              goBack(navigate, '/settings/categories');
            },
            onError: report,
          })
        }
        onCancel={() => setConfirmGarment(false)}
      />
    </div>
  );
}
