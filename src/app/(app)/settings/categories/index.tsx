import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { SettingsSection, type SettingsRow } from '@/components/ui/SettingsSection';
import { Sheet } from '@/components/ui/Sheet';
import { SkeletonList } from '@/components/ui/Skeleton';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { Wash } from '@/components/ui/Wash';
import {
  repositoryErrorCopy,
  toRepositoryError,
  type Category,
  type CategoryGender,
} from '@/data';
import { useCategories, useSaveCategory } from '@/features/categories/queries';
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

/** Client-side id for a tailor's own garment; the server issues real UUIDs in P10. */
function newCategoryId(): string {
  return `cat_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Screen 31 (§5) — the **categories manager** (R2.2e). Two lists: the platform
 * catalogue the admin owns (read-only to a tailor) and the garments this business
 * added itself. Tapping any garment opens its fields.
 */
export default function CategoriesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useToast();

  const categories = useCategories();
  const save = useSaveCategory();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [gender, setGender] = useState<CategoryGender>('female');

  const standard = (categories.data ?? []).filter((category) => category.businessId === null);
  const mine = (categories.data ?? []).filter((category) => category.businessId !== null);

  const rowFor = (category: Category): SettingsRow => ({
    key: category.id,
    label: category.name,
    hint: `${category.fields.length} ${category.fields.length === 1 ? 'field' : 'fields'} · ${GENDER_COPY[category.gender]}`,
    value: category.archivedAt ? 'Archived' : undefined,
    onPress: () => router.push(`/settings/categories/${category.id}` as never),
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
        businessId: '', // the repository stamps the caller's business id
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
          router.push(`/settings/categories/${created.id}` as never);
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
          accessibilityLabel="Back to settings"
          onPress={() => goBack(router, '/settings')}
          hitSlop={10}
          style={styles.back}
        >
          <AppText variant="label" weight="semiBold" color={colors.primary}>
            ← Settings
          </AppText>
        </Pressable>

        <View style={styles.header}>
          <AppText variant="h1">Garments &amp; fields</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            Measurements are kept per garment. Standard garments come from DIOKS and cannot be
            changed; yours can.
          </AppText>
        </View>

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
      </ScrollView>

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
        <View style={styles.sheetBody}>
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
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: layout.gutter, gap: spacing.lg },
  back: { minHeight: layout.touchTarget, justifyContent: 'center', alignSelf: 'flex-start' },
  header: { gap: spacing.xs },
  sheetBody: { gap: spacing.md },
});
