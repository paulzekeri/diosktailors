import { useEffect, useMemo, useState } from 'react';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { Sheet } from '@/components/ui/Sheet';
import type { Category, CategoryField, Gender } from '@/data';
import { STANDARD_CATEGORIES } from '@/data';
import { colors, layout, radius, spacing } from '@/theme';

import {
  ANCHOR_HELP,
  CATEGORY_TO_DIAGRAM,
  DIAGRAM_ARTWORK,
  DIAGRAM_GUIDES,
  DIAGRAM_CATALOG,
  type DiagramId,
  type GuideMeta,
} from './diagrams/categoryDiagrams';

type FigureKind = 'female' | 'male';

type Props = {
  visible: boolean;
  onClose: () => void;
  category?: Category;
  customerGender?: Gender;
  onSelect?: (fieldId: string) => void;
};

/** Concise SVG callout labels so 20–25 field schematics stay sharp with zero text overflow. */
const SVG_SHORT_LABELS: Record<string, string> = {
  'Shoulder to Waist Length': 'Shoulder–Waist',
  'Shoulder to Middle Finger Length': 'Shoulder–Finger',
  'Shoulder to Knee Length': 'Shoulder–Knee',
  'Shoulder to Shin Length (Three-Quarter Length)': 'Shoulder–Shin (3/4)',
  'Shoulder to Shoulder (Back)': 'Shoulder (Back)',
  'Shoulder to shoulder (back)': 'Shoulder (Back)',
  'Shoulder to shoulder': 'Shoulder',
  'Shoulder to Waist (Navel)': 'Shoulder–Navel',
  'Short Sleeve Length': 'Short Sleeve Len',
  'Short sleeve length': 'Short Sleeve Len',
  'Three-Quarter Sleeve Length': '3/4 Sleeve Len',
  'Three-quarter sleeve length': '3/4 Sleeve Len',
  'Long Sleeve Length': 'Long Sleeve Len',
  'Long sleeve length': 'Long Sleeve Len',
  'Short Sleeve Circumference': 'Short Sleeve Circ',
  'Short sleeve circumference': 'Short Sleeve Circ',
  'Three-Quarter Sleeve Circumference': '3/4 Sleeve Circ',
  'Three-quarter sleeve circumference': '3/4 Sleeve Circ',
  'Long sleeve circumference': 'Long Sleeve Circ',
  'Wrist Circumference': 'Wrist Circ',
  'Wrist circumference': 'Wrist Circ',
  'Shirt Neck Circumference': 'Shirt Neck',
  'Traditional Neck Circumference': 'Trad. Neck',
  'Full Agbada Sleeve Length': 'Agbada Sleeve',
  'Waistcoat Length': 'Waistcoat Len',
  'Across Chest Length': 'Across Chest Len',
  'Head Circumference': 'Head Circ',
  'Head circumference': 'Head Circ',
  'Three-Quarter Trouser Length': '3/4 Trouser Len',
  'Three-quarter pant length': '3/4 Pant Len',
  'Waist Circumference': 'Waist Circ',
  'Waist circumference': 'Waist Circ',
  'Hip Circumference': 'Hip Circ',
  'Hip circumference': 'Hip Circ',
  'Thigh Circumference': 'Thigh Circ',
  'Thigh circumference': 'Thigh Circ',
  'Knee Circumference': 'Knee Circ',
  'Knee circumference': 'Knee Circ',
  'Ankle Circumference': 'Ankle Circ',
  'Ankle circumference': 'Ankle Circ',
  'Three-quarter length': 'Three-Quarter Len',
  'Bust circumference': 'Bust Circ',
  'Under bust circumference': 'Under Bust Circ',
  'Shoulder to bust': 'Shoulder–Bust',
  'Shoulder to under bust': 'Shoulder–Underbust',
  'Shoulder to apex': 'Shoulder–Apex',
  'Bishop neck circumference': 'Bishop Neck',
  'Off-shoulder neck circumference': 'Off-Shoulder Neck',
  'Off-shoulder circumference': 'Off-Shoulder Neck',
  'Round neck depth': 'Neck Depth',
  'Round neck width': 'Neck Width',
  'Neck circumference': 'Neck Circ',
  'Three-quarter skirt length': '3/4 Skirt Len',
};

function calloutLabel(label: string): string {
  return SVG_SHORT_LABELS[label] ?? label;
}

function layoutSideLabels<T extends { meta: GuideMeta }>(
  items: T[],
  minGap = 24,
  minY = 24,
  maxY = 478,
): Array<T & { resolvedY: number }> {
  const sorted = [...items].sort((a, b) => a.meta.labelY - b.meta.labelY);
  const placed: Array<T & { resolvedY: number }> = [];

  for (const item of sorted) {
    const prevY = placed.length > 0 ? placed[placed.length - 1].resolvedY : minY - minGap;
    const y = Math.max(minY, item.meta.labelY, prevY + minGap);
    placed.push({ ...item, resolvedY: Math.min(maxY, y) });
  }

  for (let i = placed.length - 2; i >= 0; i--) {
    if (placed[i].resolvedY > placed[i + 1].resolvedY - minGap) {
      placed[i].resolvedY = Math.max(minY, placed[i + 1].resolvedY - minGap);
    }
  }

  return placed;
}

function defaultFigureFor(customerGender?: Gender, category?: Category): FigureKind {
  if (category?.gender === 'male') return 'male';
  if (category?.gender === 'female') return 'female';
  if (customerGender === 'male') return 'male';
  return 'female';
}

function defaultDiagramFor(figure: FigureKind, category?: Category): DiagramId {
  if (category && CATEGORY_TO_DIAGRAM[category.id]) {
    return CATEGORY_TO_DIAGRAM[category.id];
  }
  return figure === 'male' ? 'male_upper_body' : 'female_gown';
}

function GuideOverlay({ guide, active }: { guide: GuideMeta['guide']; active: boolean }) {
  const stroke = active ? colors.primary : colors.primaryDeep;
  const opacity = active ? 1 : 0.32;
  const strokeWidth = active ? 2.4 : 1.1;

  if (guide.kind === 'band') {
    const sag = guide.sag ?? 6;
    const midX = (guide.x1 + guide.x2) / 2;
    return (
      <g opacity={opacity} aria-hidden="true">
        <path
          d={`M ${guide.x1} ${guide.y} Q ${midX} ${guide.y - sag * 0.7} ${guide.x2} ${guide.y}`}
          fill="none"
          stroke={stroke}
          strokeWidth={strokeWidth * 0.85}
          strokeDasharray="2.5 2.5"
        />
        <path
          d={`M ${guide.x1} ${guide.y} Q ${midX} ${guide.y + sag} ${guide.x2} ${guide.y}`}
          fill="none"
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      </g>
    );
  }

  if (guide.kind === 'width') {
    return (
      <g opacity={opacity} aria-hidden="true">
        <line x1={guide.x1} y1={guide.y} x2={guide.x2} y2={guide.y} stroke={stroke} strokeWidth={strokeWidth} />
        <line x1={guide.x1} y1={guide.y - 4} x2={guide.x1} y2={guide.y + 4} stroke={stroke} strokeWidth={strokeWidth} />
        <line x1={guide.x2} y1={guide.y - 4} x2={guide.x2} y2={guide.y + 4} stroke={stroke} strokeWidth={strokeWidth} />
      </g>
    );
  }

  const pts = guide.points;
  const d = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const first = pts[0];
  const last = pts[pts.length - 1];
  return (
    <g opacity={opacity} aria-hidden="true">
      <path d={d} fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      <line x1={first.x - 4} y1={first.y} x2={first.x + 4} y2={first.y} stroke={stroke} strokeWidth={strokeWidth} />
      <line x1={last.x - 4} y1={last.y} x2={last.x + 4} y2={last.y} stroke={stroke} strokeWidth={strokeWidth} />
    </g>
  );
}

/**
 * Interactive tailoring schematic synced to the 3 Male categories & 6 Female categories.
 */
export function BodyDiagram({ visible, onClose, category, customerGender, onSelect }: Props) {
  const [figure, setFigure] = useState<FigureKind>(() => defaultFigureFor(customerGender, category));
  const [diagramId, setDiagramId] = useState<DiagramId>(() =>
    defaultDiagramFor(defaultFigureFor(customerGender, category), category),
  );
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    const nextFigure = defaultFigureFor(customerGender, category);
    const nextDiagram = defaultDiagramFor(nextFigure, category);
    setFigure(nextFigure);
    setDiagramId(nextDiagram);
    setSelectedFieldId(null);
  }, [visible, customerGender, category]);

  const diagramsForFigure = useMemo(
    () => DIAGRAM_CATALOG.filter((entry) => entry.gender === figure),
    [figure],
  );

  const activeDiagramMeta = useMemo(
    () => DIAGRAM_CATALOG.find((entry) => entry.id === diagramId) ?? diagramsForFigure[0]!,
    [diagramId, diagramsForFigure],
  );

  /** Switch to the first diagram of the chosen gender if the current diagram belongs to the other gender. */
  function handleFigureChange(nextFigure: FigureKind) {
    setFigure(nextFigure);
    const matching = DIAGRAM_CATALOG.find((d) => d.id === diagramId && d.gender === nextFigure);
    if (!matching) {
      const firstForGender = DIAGRAM_CATALOG.find((d) => d.gender === nextFigure)!;
      setDiagramId(firstForGender.id);
    }
    setSelectedFieldId(null);
  }

  const activeCategoryFields = useMemo<CategoryField[]>(() => {
    if (category && CATEGORY_TO_DIAGRAM[category.id] === activeDiagramMeta.id) {
      return [...category.fields].filter((f) => !f.archivedAt).sort((a, b) => a.order - b.order);
    }
    const standard = STANDARD_CATEGORIES.find((c) => c.id === activeDiagramMeta.categoryId);
    if (standard) {
      return [...standard.fields].filter((f) => !f.archivedAt).sort((a, b) => a.order - b.order);
    }
    return [...(category?.fields ?? [])].filter((f) => !f.archivedAt).sort((a, b) => a.order - b.order);
  }, [category, activeDiagramMeta]);

  const guidesMap = DIAGRAM_GUIDES[activeDiagramMeta.id];

  const anchored = useMemo(() => {
    return activeCategoryFields
      .map((field) => {
        const anchorKey = field.bodyAnchor ?? field.id;
        const meta = guidesMap[anchorKey];
        if (!meta) return null;
        return { field, anchorKey, meta };
      })
      .filter((entry): entry is { field: CategoryField; anchorKey: string; meta: GuideMeta } => Boolean(entry));
  }, [activeCategoryFields, guidesMap]);

  const leftLabels = useMemo(
    () => layoutSideLabels(anchored.filter((item) => item.meta.side === 'left')),
    [anchored],
  );
  const rightLabels = useMemo(
    () => layoutSideLabels(anchored.filter((item) => item.meta.side === 'right')),
    [anchored],
  );

  const selectedEntry = useMemo(
    () => anchored.find((entry) => entry.field.id === selectedFieldId) ?? anchored[0] ?? null,
    [anchored, selectedFieldId],
  );

  const selectedIsInCallerGarment = Boolean(
    selectedEntry &&
      category &&
      category.id === activeDiagramMeta.categoryId &&
      category.fields.some((f) => !f.archivedAt && f.id === selectedEntry.field.id),
  );

  const Artwork = DIAGRAM_ARTWORK[activeDiagramMeta.id];

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={activeDiagramMeta.fullTitle}
      subtitle={activeDiagramMeta.subtitle}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
        <SegmentedTabs
          accessibilityLabel="Gender measurement chart"
          value={figure}
          onChange={handleFigureChange}
          options={[
            { value: 'female', label: 'Female (6)' },
            { value: 'male', label: 'Male (3)' },
          ]}
        />

        {/* Category schematic picker — 3 for Men, 6 for Women */}
        <div
          role="tablist"
          aria-label={`${figure === 'female' ? 'Female' : 'Male'} measurement diagrams`}
          className="no-scrollbar"
          style={{
            display: 'flex',
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: 6,
          }}
        >
          {diagramsForFigure.map((entry) => {
            const active = entry.id === activeDiagramMeta.id;
            return (
              <button
                key={entry.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setDiagramId(entry.id);
                  setSelectedFieldId(null);
                }}
                style={{
                  minHeight: 36,
                  paddingLeft: 12,
                  paddingRight: 12,
                  paddingTop: 6,
                  paddingBottom: 6,
                  borderRadius: radius.sm,
                  border: `1px solid ${active ? colors.primary : colors.border}`,
                  backgroundColor: active ? colors.primaryTint : colors.surface,
                  color: active ? colors.primaryDeep : colors.ink,
                  fontSize: 12.5,
                  fontWeight: active ? 700 : 500,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {entry.shortTitle}
              </button>
            );
          })}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          backgroundColor: colors.surfaceWell,
          borderRadius: radius.md,
          border: `1px solid ${colors.hairline}`,
          paddingTop: spacing.xs,
          paddingBottom: spacing.xs,
        }}
      >
        <svg
          viewBox="0 0 380 500"
          style={{ width: '100%', maxWidth: 400, height: 'auto' }}
          role="img"
          aria-label={`${activeDiagramMeta.fullTitle} schematic diagram`}
        >
          <Artwork />

          {/* Inactive guides below, active guide highlighted on top */}
          {anchored
            .filter((entry) => entry.field.id !== selectedEntry?.field.id)
            .map((entry) => (
              <GuideOverlay key={`g_${entry.field.id}`} guide={entry.meta.guide} active={false} />
            ))}
          {selectedEntry ? (
            <GuideOverlay key={`g_sel_${selectedEntry.field.id}`} guide={selectedEntry.meta.guide} active />
          ) : null}

          {/* Left & right leader lines + interactive label callouts */}
          {[...leftLabels, ...rightLabels].map((item) => {
            const isSelected = selectedEntry?.field.id === item.field.id;
            const isLeft = item.meta.side === 'left';
            const elbowX = isLeft ? 114 : 266;
            const textAnchorX = isLeft ? 108 : 272;

            return (
              <g
                key={`${activeDiagramMeta.id}_${item.field.id}`}
                style={{ cursor: 'pointer' }}
                onClick={() => setSelectedFieldId(item.field.id)}
              >
                <polyline
                  points={`${item.meta.point.x},${item.meta.point.y} ${elbowX},${item.resolvedY} ${textAnchorX},${item.resolvedY}`}
                  fill="none"
                  stroke={isSelected ? colors.primary : colors.borderStrong}
                  strokeWidth={isSelected ? 1.8 : 0.9}
                  strokeDasharray={isSelected ? undefined : '2 2'}
                />
                <circle
                  cx={item.meta.point.x}
                  cy={item.meta.point.y}
                  r={isSelected ? 4.8 : 3}
                  fill={isSelected ? colors.primary : colors.surface}
                  stroke={isSelected ? colors.surface : colors.primaryDeep}
                  strokeWidth={1.5}
                />
                <rect
                  x={isLeft ? 2 : 268}
                  y={item.resolvedY - 11}
                  width={108}
                  height={22}
                  rx={4}
                  fill={isSelected ? colors.primaryTint : 'transparent'}
                  stroke={isSelected ? colors.primary : 'none'}
                  strokeWidth={isSelected ? 1 : 0}
                />
                <text
                  x={isLeft ? 105 : 274}
                  y={item.resolvedY + 3.2}
                  textAnchor={isLeft ? 'end' : 'start'}
                  fill={isSelected ? colors.primaryDeep : colors.ink}
                  fontSize={9}
                  fontWeight={isSelected ? 700 : 500}
                  fontFamily="inherit"
                >
                  {calloutLabel(item.field.label)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {selectedEntry ? (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: spacing.xs,
            padding: spacing.md,
            borderRadius: radius.md,
            backgroundColor: colors.primaryTint,
            border: `1px solid ${colors.border}`,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
            <AppText variant="label" weight="bold" color={colors.primaryDeep}>
              {selectedEntry.field.label}
            </AppText>
            <AppText variant="caption" color={colors.inkMuted}>
              {activeDiagramMeta.shortTitle}
            </AppText>
          </div>
          <AppText variant="caption" color={colors.ink}>
            {selectedEntry.field.hint ??
              ANCHOR_HELP[selectedEntry.anchorKey] ??
              `Measure ${selectedEntry.field.label.toLowerCase()} cleanly without pulling too tight.`}
          </AppText>
          {onSelect && selectedIsInCallerGarment ? (
            <div style={{ paddingTop: spacing.xxs }}>
              <Button
                label={`Enter ${selectedEntry.field.label}`}
                fullWidth={false}
                onPress={() => {
                  onSelect(selectedEntry.field.id);
                  onClose();
                }}
              />
            </div>
          ) : null}
        </div>
      ) : null}

      <div
        className="no-scrollbar"
        style={{
          maxHeight: 168,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        {activeCategoryFields.map((field) => {
          const anchorKey = field.bodyAnchor ?? field.id;
          const isSelected = selectedEntry?.field.id === field.id;
          return (
            <button
              key={field.id}
              type="button"
              aria-label={`Highlight ${field.label} on schematic`}
              onClick={() => setSelectedFieldId(field.id)}
              style={{
                minHeight: layout.touchTarget,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'flex-start',
                paddingLeft: spacing.sm,
                paddingRight: spacing.sm,
                paddingTop: spacing.xs,
                paddingBottom: spacing.xs,
                borderRadius: radius.sm,
                border: 'none',
                background: isSelected ? colors.surfaceWell : 'transparent',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <AppText variant="label" weight={isSelected ? 'bold' : 'semiBold'} color={isSelected ? colors.primaryDeep : colors.ink}>
                {field.order}. {field.label}
              </AppText>
              <AppText variant="caption" color={colors.inkSubtle}>
                {field.section ?? field.group}
              </AppText>
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}
