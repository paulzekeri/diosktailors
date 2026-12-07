import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { SettingsSection, type SettingsRow } from '@/components/ui/SettingsSection';
import { Sheet } from '@/components/ui/Sheet';
import { SkeletonList } from '@/components/ui/Skeleton';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { ScissorsIcon } from '@/components/ui/icons';
import {
  repositoryErrorCopy,
  toRepositoryError,
  type Category,
  type CategoryGender,
} from '@/data';
import { useCategories, useSaveCategory } from '@/features/categories/queries';
import { BodyDiagram } from '@/features/measurements/BodyDiagram';
import { goBack } from '@/lib/navigation';
import { colors, layout, spacing } from '@/theme';

const GENDER_OPTIONS: ReadonlyArray<{ value: CategoryGender; label: string }> = [
  { value: 'female', label: 'Women' },
  { value: 'male', label: 'Men' },
  { value: 'unisex', label: 'Everyone' },
];

const GENDER_COPY: Record<CategoryGender, string> = {
  male: 'men',
  female: 'women',
  unisex: 'every customer',
};

function newCategoryId(): string {
  return `cat_${Math.random().toString(36).slice(2, 10)}`;
}

export function CategoriesPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const categories = useCategories();
  const save = useSaveCategory();
  const [creating, setCreating] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [name, setName] = useState('');
  const [gender, setGender] = useState<CategoryGender>('female');

  const standard = (categories.data ?? []).filter((category) => category.businessId === null);
  const mine = (categories.data ?? []).filter((category) => category.businessId !== null);

  const rowFor = (category: Category): SettingsRow => ({
    key: category.id,
    label: category.name,
    icon: <ScissorsIcon size={19} color={category.businessId === null ? colors.primary : colors.success} />,
    hint: `${category.fields.length} ${category.fields.length === 1 ? 'field' : 'fields'} · ${GENDER_COPY[category.gender]}`,
    value: category.archivedAt ? 'Archived' : undefined,
    onPress: () => navigate(`/settings/categories/${category.id}`),
    accessibilityHint: 'Open the fields of this garment',
  });

  function createGarment() {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      toast.show({ message: 'Give the garment a name', tone: 'danger' });
      return;
    }

    save.mutate(
      {
        id: newCategoryId(),
        businessId: '',
        name: trimmed,
        gender,
        fields: [],
        order: Math.max(0, ...(categories.data ?? []).map((category) => category.order)) + 1,
        createdAt: new Date().toISOString(),
      },
      {
        onSuccess: (created) => {
          setCreating(false);
          setName('');
          toast.show({ message: `${created.name} added · now add its fields`, tone: 'success' });
          navigate(`/settings/categories/${created.id}`);
        },
        onError: (error) =>
          toast.show({
            message: repositoryErrorCopy[toRepositoryError(error).code],
            tone: 'danger',
            duration: 6000,
          }),
      },
    );
  }

  return (
    <div style={{ position: 'relative', flex: 1, height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Screen contentStyle={{ paddingTop: spacing.md, gap: spacing.lg }} bottomPadding={spacing.xxl}>
        <button
          type="button"
          aria-label="Back to settings"
          onClick={() => goBack(navigate, '/settings')}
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
            ← Settings
          </AppText>
        </button>

        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
          <AppText variant="h1">Garments &amp; fields</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            Measurements are kept per garment. Standard garments come from DIOKS and cannot be
            changed; yours can.
          </AppText>
          <div style={{ paddingTop: spacing.xs }}>
            <Button
              label="Body measurement sketch (Female & Male)"
              variant="secondary"
              fullWidth={false}
              onPress={() => setGuideOpen(true)}
            />
          </div>
        </div>

        {categories.isLoading ? (
          <SkeletonList rows={3} />
        ) : (
          <>
            <SettingsSection
              title="Standard"
              rows={standard.map(rowFor)}
              footnote="Maintained by DIOKS. Copy a garment if you need different fields."
            />

            <Button label="Add a garment" onPress={() => setCreating(true)} />

            {mine.length === 0 ? (
              <Card>
                <AppText variant="body" color={colors.inkMuted}>
                  You have not added a garment yet. Anything you sew that is not in the standard list
                  belongs here — a corset, a school uniform, a bridal train.
                </AppText>
              </Card>
            ) : (
              <SettingsSection
                title="Yours"
                rows={mine.map(rowFor)}
                footnote="Only your studio sees these garments."
              />
            )}
          </>
        )}
      </Screen>

      <Sheet
        visible={creating}
        onClose={() => setCreating(false)}
        title="New garment"
        subtitle="Name it the way you say it in the shop."
        dismissable={!save.isPending}
        footer={
          <>
            <Button label="Add garment" loading={save.isPending} onPress={createGarment} />
            <Button
              label="Cancel"
              variant="secondary"
              disabled={save.isPending}
              onPress={() => setCreating(false)}
            />
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
          <TextField
            label="Garment name"
            value={name}
            onChangeText={setName}
            placeholder="Bridal corset"
            autoCapitalize="words"
            maxLength={60}
          />
          <AppText variant="label">Who is it for?</AppText>
          <SegmentedTabs
            accessibilityLabel="Who the garment is for"
            value={gender}
            onChange={setGender}
            options={GENDER_OPTIONS}
          />
        </div>
      </Sheet>

      <BodyDiagram visible={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}
