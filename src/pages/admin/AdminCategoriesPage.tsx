import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/Card';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { repo } from '@/data';
import { categoryKeys } from '@/data/queryKeys';
import type { Category, CategoryField, CategoryGender } from '@/data/types';
import { colors, radius, spacing } from '@/theme';

export function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const categories = useQuery({
    queryKey: categoryKeys.list(),
    queryFn: () => repo.categories.list(),
  });

  const saveMutation = useMutation({
    mutationFn: (cat: Category) => repo.admin.saveGlobalCategory(cat),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: categoryKeys.all });
      toast.show({ message: 'Global category saved successfully', tone: 'success' });
      setEditingCategory(null);
    },
    onError: () => toast.show({ message: 'Could not save category', tone: 'danger' }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => repo.admin.deleteGlobalCategory(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: categoryKeys.all });
      toast.show({ message: 'Category removed', tone: 'success' });
    },
    onError: () => toast.show({ message: 'Could not remove category', tone: 'danger' }),
  });

  const list = (categories.data ?? []).filter((c) => c.businessId === null);

  function createNew() {
    setEditingCategory({
      id: `cat_global_${Date.now()}`,
      businessId: null,
      name: '',
      gender: 'unisex',
      fields: [
        { id: `f_${Date.now()}_1`, label: 'Length', group: 'length', type: 'number', order: 1 },
        { id: `f_${Date.now()}_2`, label: 'Chest / Bust', group: 'upper', type: 'number', order: 2 },
      ],
      order: list.length + 1,
      createdAt: new Date().toISOString(),
    });
  }

  function addField() {
    if (!editingCategory) return;
    const newField: CategoryField = {
      id: `f_${Date.now()}_${editingCategory.fields.length + 1}`,
      label: 'New Measurement',
      group: 'upper',
      type: 'number',
      order: editingCategory.fields.length + 1,
    };
    setEditingCategory({
      ...editingCategory,
      fields: [...editingCategory.fields, newField],
    });
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.lg }}>
      <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
          <AppText variant="h1">Global Garment Categories</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            Configure standard garments and measurement fields available to all tenant tailor studios.
          </AppText>
        </div>
        <Button label="Add Garment Category" onPress={createNew} />
      </div>

      {categories.isLoading ? (
        <SkeletonList rows={3} />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
          {list.map((cat) => (
            <Card key={cat.id} style={{ gap: spacing.sm }}>
              <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <AppText variant="h3">{cat.name}</AppText>
                  <AppText variant="caption" color={colors.inkMuted}>
                    Gender: {cat.gender} · {cat.fields.length} measurement fields
                  </AppText>
                </div>
                <div style={{ display: 'flex', flexDirection: 'row', gap: spacing.xs }}>
                  <Button label="Edit" variant="secondary" onPress={() => setEditingCategory({ ...cat })} />
                  <Button
                    label="Delete"
                    variant="ghost"
                    onPress={() => deleteMutation.mutate(cat.id)}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, paddingTop: 4 }}>
                {cat.fields.map((f) => (
                  <span
                    key={f.id}
                    style={{
                      padding: '2px 8px',
                      borderRadius: radius.sm,
                      backgroundColor: colors.surfaceMuted,
                      fontSize: 12,
                      color: colors.inkMuted,
                    }}
                  >
                    {f.label}
                  </span>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Edit / Create Modal */}
      {editingCategory ? (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: spacing.md,
            zIndex: 1000,
          }}
          onClick={() => setEditingCategory(null)}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 500 }}>
            <Card style={{ width: '100%', maxHeight: '90vh', overflowY: 'auto', gap: spacing.md }}>
            <AppText variant="h3">{editingCategory.name ? `Edit ${editingCategory.name}` : 'New Garment Category'}</AppText>

            <TextField
              label="Garment Name"
              value={editingCategory.name}
              onChangeText={(name) => setEditingCategory({ ...editingCategory, name })}
              placeholder="e.g. Senator & Agbada"
            />

            <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
              <AppText variant="label">Gender Applies To</AppText>
              <div style={{ display: 'flex', flexDirection: 'row', gap: spacing.sm }}>
                {(['unisex', 'male', 'female'] as CategoryGender[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setEditingCategory({ ...editingCategory, gender: g })}
                    style={{
                      padding: `${spacing.xs}px ${spacing.md}px`,
                      borderRadius: radius.md,
                      backgroundColor: editingCategory.gender === g ? colors.primaryTint : colors.surfaceMuted,
                      border: `1px solid ${editingCategory.gender === g ? colors.primary : colors.border}`,
                      cursor: 'pointer',
                    }}
                  >
                    <AppText variant="label" weight={editingCategory.gender === g ? 'bold' : 'semiBold'}>
                      {g.toUpperCase()}
                    </AppText>
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
              <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <AppText variant="label" weight="bold">Measurement Fields</AppText>
                <Button label="Add Field" variant="secondary" onPress={addField} />
              </div>

              {editingCategory.fields.map((field, index) => (
                <div key={field.id} style={{ display: 'flex', flexDirection: 'row', gap: spacing.xs, alignItems: 'center' }}>
                  <input
                    type="text"
                    value={field.label}
                    onChange={(e) => {
                      const nextFields = [...editingCategory.fields];
                      nextFields[index] = { ...field, label: e.target.value };
                      setEditingCategory({ ...editingCategory, fields: nextFields });
                    }}
                    style={{
                      flex: 1,
                      padding: '8px',
                      borderRadius: radius.sm,
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.surfaceWell,
                      color: colors.ink,
                      fontSize: 14,
                    }}
                    placeholder="Field name"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const nextFields = editingCategory.fields.filter((_, i) => i !== index);
                      setEditingCategory({ ...editingCategory, fields: nextFields });
                    }}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: colors.danger, padding: 8 }}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'row', gap: spacing.sm, justifyContent: 'flex-end', paddingTop: spacing.sm }}>
              <Button label="Cancel" variant="secondary" onPress={() => setEditingCategory(null)} />
              <Button
                label="Save Category"
                onPress={() => {
                  if (editingCategory.name.trim()) {
                    saveMutation.mutate(editingCategory);
                  } else {
                    toast.show({ message: 'Enter a garment name', tone: 'danger' });
                  }
                }}
                loading={saveMutation.isPending}
              />
            </div>
          </Card>
          </div>
        </div>
      ) : null}
    </div>
  );
}
