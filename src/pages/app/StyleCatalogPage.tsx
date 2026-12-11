import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { SearchField } from '@/components/ui/SearchField';
import { Sheet } from '@/components/ui/Sheet';
import { SkeletonList } from '@/components/ui/Skeleton';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import {
  MessageCircleIcon,
  PlusIcon,
  ScissorsIcon,
  TemplatesIcon,
} from '@/components/ui/icons';
import { repo, repositoryErrorCopy, toRepositoryError } from '@/data';
import { systemKeys } from '@/data/queryKeys';
import type { CategoryGender, StyleCatalogItem } from '@/data/types';
import {
  useCreateStyleItem,
  useRemoveStyleItem,
  useStyleCatalog,
  useUpdateStyleItem,
} from '@/features/catalog/queries';
import { resolveCatalogImage } from '@/features/catalog/sampleImages';
import { useLiveCategories } from '@/features/categories/queries';
import { useCustomers } from '@/features/customers/queries';
import { useBusiness } from '@/features/settings/queries';
import { useReadOnly } from '@/features/subscription/queries';
import { formatNaira } from '@/lib/date';
import { imageErrorCopy, pickImage, takePhoto } from '@/lib/image';
import { goBack, openExternalUrl } from '@/lib/navigation';
import { colors, fontFamily, fontWeights, layout, radius, shadows, spacing } from '@/theme';

type FilterTab = 'all' | 'featured' | 'female' | 'male' | 'unisex';

interface StyleDraft {
  id?: string;
  title: string;
  categoryId: string;
  gender: CategoryGender;
  imageUrl: string;
  basePriceNgn: string;
  turnaroundDays: string;
  fabricNotes: string;
  featured: boolean;
}

const EMPTY_DRAFT: StyleDraft = {
  title: '',
  categoryId: '',
  gender: 'female',
  imageUrl: '',
  basePriceNgn: '',
  turnaroundDays: '7',
  fabricNotes: '',
  featured: false,
};

function genderLabel(gender: CategoryGender): string {
  if (gender === 'female') return 'Women';
  if (gender === 'male') return 'Men';
  return 'Unisex';
}

function CatalogPhoto({
  imageUrl,
  title,
  aspectRatio = '3 / 4',
  maxHeight,
}: {
  imageUrl?: string;
  title: string;
  aspectRatio?: string;
  maxHeight?: number;
}) {
  const [failed, setFailed] = useState(false);
  const resolved = resolveCatalogImage(imageUrl);

  if (!resolved || failed) {
    return (
      <div
        style={{
          width: '100%',
          aspectRatio,
          maxHeight,
          background: `linear-gradient(155deg, ${colors.primaryTint} 0%, ${colors.surfaceMuted} 100%)`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: spacing.md,
          gap: spacing.xs,
          textAlign: 'center',
        }}
      >
        <ScissorsIcon size={28} color={colors.primary} />
        <AppText variant="caption" color={colors.inkMuted} numberOfLines={2}>
          {title || 'Style photo'}
        </AppText>
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={title}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      style={{
        width: '100%',
        aspectRatio,
        maxHeight,
        objectFit: 'cover',
        display: 'block',
        backgroundColor: colors.surfaceMuted,
      }}
    />
  );
}

export function StyleCatalogPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const readOnly = useReadOnly();
  const systemConfig = useQuery({
    queryKey: systemKeys.config(),
    queryFn: () => repo.system.getConfig(),
  });
  const business = useBusiness();
  const catalog = useStyleCatalog();
  const categories = useLiveCategories();
  const customers = useCustomers();
  const createStyle = useCreateStyleItem();
  const updateStyle = useUpdateStyleItem();
  const removeStyle = useRemoveStyleItem();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterTab>('all');
  const [selected, setSelected] = useState<StyleCatalogItem | null>(null);
  const [pickingCustomerFor, setPickingCustomerFor] = useState<StyleCatalogItem | null>(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState<StyleDraft>(EMPTY_DRAFT);
  const [confirmDelete, setConfirmDelete] = useState<StyleCatalogItem | null>(null);
  const [pickingPhoto, setPickingPhoto] = useState(false);

  const items = catalog.data ?? [];
  const categoryList = categories.data ?? [];
  const customerList = customers.data ?? [];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === 'featured' && !item.featured) return false;
      if ((filter === 'female' || filter === 'male' || filter === 'unisex') && item.gender !== filter) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.categoryName ?? '').toLowerCase().includes(q) ||
        (item.fabricNotes ?? '').toLowerCase().includes(q)
      );
    });
  }, [items, filter, query]);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customerList;
    return customerList.filter(
      (c) => c.fullName.toLowerCase().includes(q) || c.phoneE164.includes(q),
    );
  }, [customerList, customerSearch]);

  function openNewEditor() {
    const defaultCategory = categoryList.find((c) => c.gender === 'female') ?? categoryList[0];
    setDraft({
      ...EMPTY_DRAFT,
      categoryId: defaultCategory?.id ?? '',
      gender: defaultCategory?.gender ?? 'female',
    });
    setEditorOpen(true);
  }

  function openEditEditor(item: StyleCatalogItem) {
    setSelected(null);
    setDraft({
      id: item.id,
      title: item.title,
      categoryId: item.categoryId ?? '',
      gender: item.gender,
      imageUrl: item.imageUrl,
      basePriceNgn: item.basePriceNgn ? String(item.basePriceNgn) : '',
      turnaroundDays: item.turnaroundDays ? String(item.turnaroundDays) : '7',
      fabricNotes: item.fabricNotes ?? '',
      featured: Boolean(item.featured),
    });
    setEditorOpen(true);
  }

  async function handlePickPhoto(source: 'library' | 'camera') {
    try {
      setPickingPhoto(true);
      const picked =
        source === 'camera'
          ? await takePhoto({ maxWidth: 1000 })
          : await pickImage({ maxWidth: 1000, allowsEditing: false });
      if (!picked) return;
      setDraft((prev) => ({ ...prev, imageUrl: picked.uri }));
    } catch (caught) {
      const code =
        caught instanceof Error && caught.message === 'permission_denied'
          ? 'permission_denied'
          : 'unknown';
      toast.show({ message: imageErrorCopy[code], tone: 'danger', duration: 6000 });
    } finally {
      setPickingPhoto(false);
    }
  }

  function saveDraft() {
    const title = draft.title.trim();
    if (title.length < 2) {
      toast.show({ message: 'Give this style a name (at least 2 characters)', tone: 'danger' });
      return;
    }

    const matchedCategory = categoryList.find((c) => c.id === draft.categoryId);
    const parsedPrice = draft.basePriceNgn.trim() ? Number(draft.basePriceNgn) : undefined;
    const parsedDays = draft.turnaroundDays.trim() ? Number(draft.turnaroundDays) : undefined;

    if (parsedPrice !== undefined && (!Number.isFinite(parsedPrice) || parsedPrice < 0)) {
      toast.show({ message: 'Enter a valid starting price', tone: 'danger' });
      return;
    }

    const payload = {
      title,
      categoryId: matchedCategory?.id || undefined,
      categoryName: matchedCategory?.name || undefined,
      gender: draft.gender,
      imageUrl: draft.imageUrl || '',
      basePriceNgn: parsedPrice && parsedPrice > 0 ? Math.round(parsedPrice) : undefined,
      turnaroundDays: parsedDays && parsedDays > 0 ? Math.round(parsedDays) : undefined,
      fabricNotes: draft.fabricNotes.trim() || undefined,
      featured: draft.featured,
    };

    if (draft.id) {
      updateStyle.mutate(
        { id: draft.id, patch: payload },
        {
          onSuccess: () => {
            setEditorOpen(false);
            toast.show({ message: 'Style updated', tone: 'success' });
          },
          onError: (err) =>
            toast.show({
              message: repositoryErrorCopy[toRepositoryError(err).code],
              tone: 'danger',
            }),
        },
      );
      return;
    }

    createStyle.mutate(payload, {
      onSuccess: () => {
        setEditorOpen(false);
        toast.show({ message: 'Added to style catalog', tone: 'success' });
      },
      onError: (err) =>
        toast.show({
          message: repositoryErrorCopy[toRepositoryError(err).code],
          tone: 'danger',
        }),
    });
  }

  function confirmDeleteStyle() {
    if (!confirmDelete) return;
    removeStyle.mutate(confirmDelete.id, {
      onSuccess: () => {
        setConfirmDelete(null);
        setSelected(null);
        toast.show({ message: 'Removed from catalog', tone: 'success' });
      },
      onError: (err) =>
        toast.show({
          message: repositoryErrorCopy[toRepositoryError(err).code],
          tone: 'danger',
        }),
    });
  }

  function shareOnWhatsApp(item: StyleCatalogItem) {
    const studio = business.data?.businessName ?? 'our studio';
    const parts = [
      `Hello! Here is a style from ${studio}: *${item.title}*`,
      item.basePriceNgn ? `Starting price: ${formatNaira(item.basePriceNgn)}` : null,
      item.turnaroundDays ? `Estimated sewing time: ${item.turnaroundDays} days` : null,
      item.fabricNotes ? `Fabric / details: ${item.fabricNotes}` : null,
      'Let us know if you would like us to sew this for you!',
    ].filter(Boolean);
    openExternalUrl(`https://wa.me/?text=${encodeURIComponent(parts.join('\n'))}`);
  }

  function startJobWithCustomer(style: StyleCatalogItem, customerId: string) {
    const params = new URLSearchParams();
    params.set('styleTitle', style.title);
    if (style.basePriceNgn) params.set('amountCharged', String(style.basePriceNgn));
    if (style.turnaroundDays) params.set('days', String(style.turnaroundDays));
    if (style.fabricNotes) params.set('notes', style.fabricNotes);
    setPickingCustomerFor(null);
    setSelected(null);
    navigate(`/customers/${customerId}/projects/new?${params.toString()}`);
  }

  const saving = createStyle.isPending || updateStyle.isPending;

  if (!systemConfig.isLoading && systemConfig.data && !systemConfig.data.styleCatalogEnabled) {
    return (
      <Screen contentStyle={{ paddingTop: spacing.xl, gap: spacing.lg }}>
        <EmptyState
          icon={<TemplatesIcon size={28} color={colors.primary} />}
          title="Style catalog is coming soon"
          description="This module is currently deferred for V1 launch and will unlock automatically when enabled by your platform administrator."
          actionLabel="Back to Studio menu"
          onAction={() => goBack(navigate, '/more')}
        />
      </Screen>
    );
  }

  return (
    <div
      style={{
        position: 'relative',
        flex: 1,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <Screen contentStyle={{ paddingTop: spacing.md, gap: spacing.lg }} bottomPadding={spacing.xxl}>
        <button
          type="button"
          aria-label="Back to Studio menu"
          onClick={() => goBack(navigate, '/more')}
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
            ← Studio menu
          </AppText>
        </button>

        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: spacing.md,
          }}
        >
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
            <AppText variant="h1">Style catalog</AppText>
            <AppText variant="body" color={colors.inkMuted}>
              Save finished outfits to show customers during consultations.
            </AppText>
          </div>
          {!readOnly ? (
            <Button
              label="Add"
              fullWidth={false}
              icon={<PlusIcon size={18} color={colors.white} />}
              onPress={openNewEditor}
              style={{ paddingLeft: spacing.md, paddingRight: spacing.md }}
            />
          ) : null}
        </div>

        <SearchField
          value={query}
          onChangeText={setQuery}
          placeholder="Search outfits, fabrics, or garments"
          accessibilityLabel="Search style catalog"
        />

        {/* Interactive segmented filter bar */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            gap: spacing.xs,
            overflowX: 'auto',
            paddingBottom: 2,
          }}
        >
          {(
            [
              { id: 'all', label: `All (${items.length})` },
              { id: 'featured', label: 'Featured' },
              { id: 'female', label: 'Women' },
              { id: 'male', label: 'Men' },
              { id: 'unisex', label: 'Unisex' },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                style={{
                  minHeight: layout.touchTarget,
                  paddingLeft: spacing.md,
                  paddingRight: spacing.md,
                  borderRadius: radius.md,
                  backgroundColor: active ? colors.primaryTint : colors.surfaceMuted,
                  border: `1px solid ${active ? colors.primary : colors.border}`,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AppText
                  variant="caption"
                  weight={active ? 'bold' : 'semiBold'}
                  color={active ? colors.primaryDeep : colors.inkMuted}
                >
                  {tab.label}
                </AppText>
              </button>
            );
          })}
        </div>

        {catalog.isLoading ? (
          <SkeletonList rows={3} />
        ) : catalog.isError ? (
          <EmptyState
            tone="error"
            title="Could not load style catalog"
            description={repositoryErrorCopy[toRepositoryError(catalog.error).code]}
            actionLabel="Try again"
            onAction={() => void catalog.refetch()}
          />
        ) : filtered.length === 0 ? (
          items.length === 0 ? (
            <EmptyState
              icon={<TemplatesIcon size={28} color={colors.primary} />}
              title="Your lookbook is empty"
              description="Add photos of your best finished outfits, starting prices, and fabric notes to show clients in person."
              actionLabel={readOnly ? undefined : 'Add first style'}
              onAction={readOnly ? undefined : openNewEditor}
            />
          ) : (
            <EmptyState
              title="No matching styles"
              description="Try another search term or switch the gender filter."
              actionLabel="Show all styles"
              onAction={() => {
                setQuery('');
                setFilter('all');
              }}
            />
          )
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: spacing.md,
            }}
          >
            {filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelected(item)}
                style={{
                  textAlign: 'left',
                  padding: 0,
                  borderRadius: radius.md,
                  backgroundColor: colors.surface,
                  border: `1px solid ${colors.border}`,
                  overflow: 'hidden',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  ...shadows.e1,
                }}
              >
                <CatalogPhoto imageUrl={item.imageUrl} title={item.title} />
                <div
                  style={{
                    padding: spacing.sm + 2,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <span
                    style={{
                      fontFamily: fontFamily.medium,
                      fontWeight: fontWeights.medium,
                      fontSize: 11,
                      lineHeight: '14px',
                      color: colors.inkSubtle,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {[item.categoryName, genderLabel(item.gender), item.featured ? 'Featured' : null]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                  <AppText variant="label" weight="semiBold" numberOfLines={2}>
                    {item.title}
                  </AppText>
                  <span
                    style={{
                      fontFamily: fontFamily.semiBold,
                      fontWeight: fontWeights.semiBold,
                      fontSize: 13,
                      lineHeight: '18px',
                      fontVariantNumeric: 'tabular-nums',
                      color: colors.primaryDeep,
                    }}
                  >
                    {[
                      item.basePriceNgn ? formatNaira(item.basePriceNgn) : 'Price on quote',
                      item.turnaroundDays ? `${item.turnaroundDays}d` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </Screen>

      {/* Consultation Detail Bottom Sheet */}
      <Sheet
        visible={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title}
        subtitle={
          selected
            ? [
                selected.categoryName,
                genderLabel(selected.gender),
                selected.turnaroundDays ? `${selected.turnaroundDays} days sewing` : null,
              ]
                .filter(Boolean)
                .join(' · ')
            : undefined
        }
        footer={
          selected ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
              {!readOnly ? (
                <Button
                  label="Start job for customer"
                  onPress={() => {
                    setCustomerSearch('');
                    setPickingCustomerFor(selected);
                  }}
                />
              ) : null}
              <Button
                label="Share style on WhatsApp"
                variant="whatsapp"
                icon={<MessageCircleIcon size={18} color={colors.white} />}
                onPress={() => shareOnWhatsApp(selected)}
              />
              {!readOnly ? (
                <div style={{ display: 'flex', flexDirection: 'row', gap: spacing.xs }}>
                  <Button
                    label="Edit details"
                    variant="secondary"
                    onPress={() => openEditEditor(selected)}
                  />
                  <Button
                    label="Delete"
                    variant="ghost"
                    onPress={() => setConfirmDelete(selected)}
                  />
                </div>
              ) : null}
            </div>
          ) : undefined
        }
      >
        {selected ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
            <div style={{ borderRadius: radius.md, overflow: 'hidden', border: `1px solid ${colors.border}` }}>
              <CatalogPhoto
                imageUrl={selected.imageUrl}
                title={selected.title}
                aspectRatio="3 / 4"
                maxHeight={320}
              />
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                paddingBottom: spacing.sm,
                borderBottom: `1px solid ${colors.hairline}`,
              }}
            >
              <AppText variant="caption" color={colors.inkMuted}>
                Starting tailoring fee
              </AppText>
              <AppText variant="h2" weight="bold" tabular color={colors.primaryDeep}>
                {selected.basePriceNgn ? formatNaira(selected.basePriceNgn) : 'Quote on request'}
              </AppText>
            </div>

            {selected.fabricNotes ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <AppText variant="caption" color={colors.inkMuted}>
                  Fabric &amp; yardage notes
                </AppText>
                <AppText variant="body">{selected.fabricNotes}</AppText>
              </div>
            ) : null}
          </div>
        ) : null}
      </Sheet>

      {/* Customer Picker Sheet to launch a new job directly from a style */}
      <Sheet
        visible={Boolean(pickingCustomerFor)}
        onClose={() => setPickingCustomerFor(null)}
        title="Pick customer"
        subtitle={
          pickingCustomerFor
            ? `Start a new "${pickingCustomerFor.title}" job`
            : undefined
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
          <SearchField
            value={customerSearch}
            onChangeText={setCustomerSearch}
            placeholder="Search customer by name or phone"
            accessibilityLabel="Search customers"
          />
          {customers.isLoading ? (
            <SkeletonList rows={3} />
          ) : filteredCustomers.length === 0 ? (
            <EmptyState
              title="No customers found"
              description="Add a customer first, then attach any style from your catalog."
              actionLabel="Add new customer"
              onAction={() => {
                setPickingCustomerFor(null);
                setSelected(null);
                navigate('/customers/new');
              }}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
              {filteredCustomers.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => pickingCustomerFor && startJobWithCustomer(pickingCustomerFor, c.id)}
                  style={{
                    minHeight: 56,
                    padding: `${spacing.sm}px ${spacing.md}px`,
                    borderRadius: radius.md,
                    backgroundColor: colors.surfaceMuted,
                    border: `1px solid ${colors.border}`,
                    display: 'flex',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <AppText variant="label" weight="semiBold">
                      {c.fullName}
                    </AppText>
                    <AppText variant="caption" color={colors.inkMuted}>
                      {c.phoneE164}
                    </AppText>
                  </div>
                  <AppText variant="caption" weight="semiBold" color={colors.primary}>
                    Select →
                  </AppText>
                </button>
              ))}
            </div>
          )}
        </div>
      </Sheet>

      {/* Add / Edit Style Sheet */}
      <Sheet
        visible={editorOpen}
        onClose={() => !saving && setEditorOpen(false)}
        dismissable={!saving}
        title={draft.id ? 'Edit style' : 'Add style to catalog'}
        subtitle="Upload an outfit photo and set consultation details."
        footer={
          <div style={{ display: 'flex', flexDirection: 'row', gap: spacing.sm }}>
            <Button
              label="Cancel"
              variant="secondary"
              disabled={saving}
              onPress={() => setEditorOpen(false)}
            />
            <Button
              label={draft.id ? 'Save changes' : 'Save style'}
              loading={saving}
              onPress={saveDraft}
            />
          </div>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
          {/* Photo preview + upload buttons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
            <AppText variant="label" color={colors.inkMuted}>
              Outfit photo
            </AppText>
            <div style={{ borderRadius: radius.md, overflow: 'hidden', border: `1px solid ${colors.border}` }}>
              <CatalogPhoto
                imageUrl={draft.imageUrl}
                title={draft.title || 'Preview'}
                aspectRatio="4 / 3"
                maxHeight={220}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'row', gap: spacing.xs }}>
              <Button
                label="Choose photo"
                variant="secondary"
                loading={pickingPhoto}
                onPress={() => void handlePickPhoto('library')}
              />
              <Button
                label="Take photo"
                variant="secondary"
                loading={pickingPhoto}
                onPress={() => void handlePickPhoto('camera')}
              />
            </div>
          </div>

          <TextField
            label="Style name"
            value={draft.title}
            onChangeText={(title) => setDraft((prev) => ({ ...prev, title }))}
            placeholder="e.g. Emerald Silk Mermaid Gown"
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
            <AppText variant="label" color={colors.inkMuted}>
              Who wears this?
            </AppText>
            <div style={{ display: 'flex', flexDirection: 'row', gap: spacing.xs }}>
              {(['female', 'male', 'unisex'] as const).map((g) => {
                const active = draft.gender === g;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, gender: g }))}
                    style={{
                      flex: 1,
                      minHeight: layout.touchTarget,
                      borderRadius: radius.md,
                      backgroundColor: active ? colors.primaryTint : colors.surfaceMuted,
                      border: `1px solid ${active ? colors.primary : colors.border}`,
                      cursor: 'pointer',
                    }}
                  >
                    <AppText
                      variant="label"
                      weight={active ? 'bold' : 'semiBold'}
                      color={active ? colors.primaryDeep : colors.inkMuted}
                    >
                      {genderLabel(g)}
                    </AppText>
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
            <AppText variant="label" color={colors.inkMuted}>
              Garment category
            </AppText>
            <select
              value={draft.categoryId}
              onChange={(e) => setDraft((prev) => ({ ...prev, categoryId: e.target.value }))}
              aria-label="Garment category"
              style={{
                minHeight: layout.inputHeight,
                paddingLeft: spacing.md,
                paddingRight: spacing.md,
                borderRadius: radius.sm,
                border: `1px solid ${colors.borderStrong}`,
                backgroundColor: colors.surface,
                color: colors.ink,
                fontFamily: fontFamily.regular,
                fontSize: 15,
              }}
            >
              <option value="">Select a garment (optional)</option>
              {categoryList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({genderLabel(c.gender)})
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: spacing.sm }}>
            <TextField
              label="Starting price (₦)"
              value={draft.basePriceNgn}
              onChangeText={(basePriceNgn) => setDraft((prev) => ({ ...prev, basePriceNgn }))}
              placeholder="e.g. 45000"
              keyboardType="numeric"
            />
            <TextField
              label="Sewing days"
              value={draft.turnaroundDays}
              onChangeText={(turnaroundDays) => setDraft((prev) => ({ ...prev, turnaroundDays }))}
              placeholder="e.g. 7"
              keyboardType="numeric"
            />
          </div>

          <TextField
            label="Fabric &amp; yardage notes"
            value={draft.fabricNotes}
            onChangeText={(fabricNotes) => setDraft((prev) => ({ ...prev, fabricNotes }))}
            placeholder="e.g. 4 yards crepe silk, beaded neckline..."
            multiline
            numberOfLines={3}
          />

          <button
            type="button"
            role="switch"
            aria-checked={draft.featured}
            onClick={() => setDraft((prev) => ({ ...prev, featured: !prev.featured }))}
            style={{
              minHeight: layout.touchTarget,
              padding: `${spacing.xs}px ${spacing.md}px`,
              borderRadius: radius.md,
              backgroundColor: draft.featured ? colors.primaryTint : colors.surfaceMuted,
              border: `1px solid ${draft.featured ? colors.primary : colors.border}`,
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
            }}
          >
            <AppText
              variant="label"
              weight="semiBold"
              color={draft.featured ? colors.primaryDeep : colors.ink}
            >
              Pin to Featured styles
            </AppText>
            <AppText
              variant="caption"
              weight="bold"
              color={draft.featured ? colors.primary : colors.inkSubtle}
            >
              {draft.featured ? 'ON' : 'OFF'}
            </AppText>
          </button>
        </div>
      </Sheet>

      <ConfirmDialog
        visible={Boolean(confirmDelete)}
        title="Delete style from catalog?"
        message={`"${confirmDelete?.title ?? ''}" will be removed from your lookbook. Existing customer jobs are unaffected.`}
        confirmLabel="Delete"
        destructive
        loading={removeStyle.isPending}
        onConfirm={confirmDeleteStyle}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
