import { useEffect, useMemo, useState } from 'react';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { Sheet } from '@/components/ui/Sheet';
import type { Category, CategoryField, Gender } from '@/data';
import { STANDARD_CATEGORIES } from '@/data';
import { colors, layout, radius, spacing } from '@/theme';

type FigureKind = 'female' | 'male';
type ScopeMode = 'garment' | 'all';

type Props = {
  visible: boolean;
  onClose: () => void;
  category?: Category;
  customerGender?: Gender;
  onSelect?: (fieldId: string) => void;
};

interface GuideMeta {
  side: 'left' | 'right';
  labelY: number;
  point: { x: number; y: number };
  guide:
    | { kind: 'band'; x1: number; x2: number; y: number; sag?: number }
    | { kind: 'width'; x1: number; x2: number; y: number }
    | { kind: 'span'; points: ReadonlyArray<{ x: number; y: number }> };
}

/** Plain-English guidance so anyone unfamiliar with tailoring terms knows where to measure. */
const PLAIN_HELP: Record<string, string> = {
  neck: 'Wrap the tape loosely around the base of the neck where a shirt collar sits.',
  shoulder: 'Measure across the back from the outer bone of one shoulder to the other.',
  chest: 'Wrap level around the fullest part of the chest, just under the armpits.',
  bust: 'Wrap level around the fullest part of the bust and across the shoulder blades.',
  under_bust: 'Wrap snugly around the ribcage directly underneath the bust.',
  bicep: 'Measure around the fullest part of the relaxed upper arm.',
  wrist: 'Measure around the wrist bone where a cuff or watch sits.',
  waist: 'Measure around the natural narrowest part of the waist above the belly button.',
  hip: 'Stand with feet together and wrap around the widest part of the hips and seat.',
  crotch: 'Measure from the front waistband down through the legs up to the back waistband.',
  thigh: 'Wrap around the fullest upper part of one thigh just below the seat.',
  knee: 'Measure around the leg straight across the center of the kneecap.',
  ankle: 'Measure around the ankle just above the ankle bone.',
  inseam: 'Measure along the inside of the leg from the crotch seam down to the ankle.',
  sleeve: 'Measure from the shoulder tip down a slightly bent elbow to the wrist bone.',
  torso_length: 'Measure straight down from the base of the neck/shoulder to the shirt or jacket hem.',
  full_length: 'Measure from the highest shoulder point near the neck straight down to ankle length.',
  skirt_length: 'Measure from the natural waist straight down the side to where the skirt should end.',
  leg_length: 'Measure down the outside of the leg from the waist to the ankle or hem.',
  back_length: 'Measure down the center back from the prominent neck bone to the natural waist.',
  front_length: 'Measure from the shoulder-neck point straight over the bust down to the waist.',
};

/**
 * Female & male figure geometry on a 340×440 architectural croquis canvas.
 * Center axis sits at x = 170; left/right margin columns hold non-overlapping callouts.
 */
export const FEMALE_GUIDES: Record<string, GuideMeta> = {
  neck: {
    side: 'left',
    labelY: 56,
    point: { x: 162, y: 72 },
    guide: { kind: 'band', x1: 160, x2: 180, y: 72, sag: 5 },
  },
  shoulder: {
    side: 'right',
    labelY: 74,
    point: { x: 208, y: 92 },
    guide: { kind: 'width', x1: 132, x2: 208, y: 92 },
  },
  chest: {
    side: 'right',
    labelY: 102,
    point: { x: 203, y: 118 },
    guide: { kind: 'band', x1: 137, x2: 203, y: 118, sag: 6 },
  },
  bust: {
    side: 'left',
    labelY: 112,
    point: { x: 136, y: 128 },
    guide: { kind: 'band', x1: 136, x2: 204, y: 128, sag: 7 },
  },
  under_bust: {
    side: 'left',
    labelY: 140,
    point: { x: 143, y: 144 },
    guide: { kind: 'band', x1: 143, x2: 197, y: 144, sag: 5 },
  },
  bicep: {
    side: 'left',
    labelY: 84,
    point: { x: 125, y: 122 },
    guide: { kind: 'band', x1: 120, x2: 133, y: 122, sag: 3 },
  },
  back_length: {
    side: 'right',
    labelY: 128,
    point: { x: 170, y: 124 },
    guide: { kind: 'span', points: [{ x: 170, y: 78 }, { x: 170, y: 166 }] },
  },
  front_length: {
    side: 'right',
    labelY: 152,
    point: { x: 184, y: 148 },
    guide: { kind: 'span', points: [{ x: 182, y: 80 }, { x: 186, y: 128 }, { x: 182, y: 166 }] },
  },
  sleeve: {
    side: 'left',
    labelY: 168,
    point: { x: 119, y: 154 },
    guide: { kind: 'span', points: [{ x: 130, y: 92 }, { x: 118, y: 152 }, { x: 109, y: 206 }] },
  },
  waist: {
    side: 'left',
    labelY: 192,
    point: { x: 146, y: 166 },
    guide: { kind: 'band', x1: 146, x2: 194, y: 166, sag: 5 },
  },
  torso_length: {
    side: 'right',
    labelY: 178,
    point: { x: 190, y: 176 },
    guide: { kind: 'span', points: [{ x: 188, y: 82 }, { x: 188, y: 198 }] },
  },
  wrist: {
    side: 'left',
    labelY: 220,
    point: { x: 112, y: 206 },
    guide: { kind: 'band', x1: 110, x2: 119, y: 206, sag: 2 },
  },
  hip: {
    side: 'right',
    labelY: 206,
    point: { x: 212, y: 204 },
    guide: { kind: 'band', x1: 128, x2: 212, y: 204, sag: 7 },
  },
  crotch: {
    side: 'right',
    labelY: 234,
    point: { x: 170, y: 220 },
    guide: { kind: 'span', points: [{ x: 170, y: 166 }, { x: 170, y: 222 }] },
  },
  thigh: {
    side: 'left',
    labelY: 254,
    point: { x: 132, y: 248 },
    guide: { kind: 'band', x1: 131, x2: 157, y: 248, sag: 4 },
  },
  skirt_length: {
    side: 'left',
    labelY: 288,
    point: { x: 124, y: 274 },
    guide: { kind: 'span', points: [{ x: 142, y: 166 }, { x: 124, y: 212 }, { x: 124, y: 318 }] },
  },
  full_length: {
    side: 'right',
    labelY: 266,
    point: { x: 222, y: 262 },
    guide: { kind: 'span', points: [{ x: 194, y: 80 }, { x: 222, y: 210 }, { x: 222, y: 392 }] },
  },
  leg_length: {
    side: 'right',
    labelY: 300,
    point: { x: 210, y: 294 },
    guide: { kind: 'span', points: [{ x: 196, y: 166 }, { x: 212, y: 212 }, { x: 202, y: 396 }] },
  },
  knee: {
    side: 'left',
    labelY: 320,
    point: { x: 139, y: 304 },
    guide: { kind: 'band', x1: 139, x2: 157, y: 304, sag: 3 },
  },
  inseam: {
    side: 'right',
    labelY: 344,
    point: { x: 176, y: 318 },
    guide: { kind: 'span', points: [{ x: 170, y: 226 }, { x: 184, y: 394 }] },
  },
  ankle: {
    side: 'left',
    labelY: 392,
    point: { x: 144, y: 396 },
    guide: { kind: 'band', x1: 144, x2: 156, y: 396, sag: 2 },
  },
};

export const MALE_GUIDES: Record<string, GuideMeta> = {
  neck: {
    side: 'left',
    labelY: 56,
    point: { x: 158, y: 72 },
    guide: { kind: 'band', x1: 156, x2: 184, y: 72, sag: 5 },
  },
  shoulder: {
    side: 'right',
    labelY: 74,
    point: { x: 218, y: 90 },
    guide: { kind: 'width', x1: 122, x2: 218, y: 90 },
  },
  chest: {
    side: 'left',
    labelY: 112,
    point: { x: 130, y: 120 },
    guide: { kind: 'band', x1: 130, x2: 210, y: 120, sag: 6 },
  },
  bust: {
    side: 'left',
    labelY: 112,
    point: { x: 130, y: 124 },
    guide: { kind: 'band', x1: 130, x2: 210, y: 124, sag: 6 },
  },
  under_bust: {
    side: 'left',
    labelY: 140,
    point: { x: 135, y: 142 },
    guide: { kind: 'band', x1: 135, x2: 205, y: 142, sag: 5 },
  },
  bicep: {
    side: 'left',
    labelY: 84,
    point: { x: 116, y: 124 },
    guide: { kind: 'band', x1: 112, x2: 127, y: 124, sag: 3 },
  },
  back_length: {
    side: 'right',
    labelY: 128,
    point: { x: 170, y: 124 },
    guide: { kind: 'span', points: [{ x: 170, y: 76 }, { x: 170, y: 168 }] },
  },
  front_length: {
    side: 'right',
    labelY: 152,
    point: { x: 186, y: 148 },
    guide: { kind: 'span', points: [{ x: 184, y: 78 }, { x: 186, y: 168 }] },
  },
  sleeve: {
    side: 'left',
    labelY: 168,
    point: { x: 110, y: 154 },
    guide: { kind: 'span', points: [{ x: 120, y: 90 }, { x: 109, y: 154 }, { x: 102, y: 208 }] },
  },
  waist: {
    side: 'left',
    labelY: 192,
    point: { x: 140, y: 168 },
    guide: { kind: 'band', x1: 140, x2: 200, y: 168, sag: 5 },
  },
  torso_length: {
    side: 'right',
    labelY: 178,
    point: { x: 192, y: 176 },
    guide: { kind: 'span', points: [{ x: 190, y: 80 }, { x: 190, y: 200 }] },
  },
  wrist: {
    side: 'left',
    labelY: 220,
    point: { x: 106, y: 208 },
    guide: { kind: 'band', x1: 104, x2: 114, y: 208, sag: 2 },
  },
  hip: {
    side: 'right',
    labelY: 206,
    point: { x: 204, y: 200 },
    guide: { kind: 'band', x1: 136, x2: 204, y: 200, sag: 6 },
  },
  crotch: {
    side: 'right',
    labelY: 234,
    point: { x: 170, y: 218 },
    guide: { kind: 'span', points: [{ x: 170, y: 168 }, { x: 170, y: 220 }] },
  },
  thigh: {
    side: 'left',
    labelY: 254,
    point: { x: 134, y: 248 },
    guide: { kind: 'band', x1: 134, x2: 160, y: 248, sag: 4 },
  },
  skirt_length: {
    side: 'left',
    labelY: 288,
    point: { x: 126, y: 274 },
    guide: { kind: 'span', points: [{ x: 138, y: 168 }, { x: 126, y: 212 }, { x: 126, y: 318 }] },
  },
  full_length: {
    side: 'right',
    labelY: 266,
    point: { x: 222, y: 262 },
    guide: { kind: 'span', points: [{ x: 196, y: 78 }, { x: 222, y: 204 }, { x: 222, y: 394 }] },
  },
  leg_length: {
    side: 'right',
    labelY: 300,
    point: { x: 210, y: 294 },
    guide: { kind: 'span', points: [{ x: 200, y: 168 }, { x: 210, y: 206 }, { x: 202, y: 396 }] },
  },
  knee: {
    side: 'left',
    labelY: 320,
    point: { x: 139, y: 304 },
    guide: { kind: 'band', x1: 139, x2: 159, y: 304, sag: 3 },
  },
  inseam: {
    side: 'right',
    labelY: 344,
    point: { x: 176, y: 318 },
    guide: { kind: 'span', points: [{ x: 170, y: 224 }, { x: 184, y: 394 }] },
  },
  ankle: {
    side: 'left',
    labelY: 392,
    point: { x: 143, y: 396 },
    guide: { kind: 'band', x1: 143, x2: 157, y: 396, sag: 2 },
  },
};

/** Full standard body reference fields deduplicated by bodyAnchor for "Full body guide" mode. */
const FULL_REFERENCE_FIELDS: ReadonlyArray<CategoryField> = (() => {
  const seenAnchors = new Set<string>();
  const collected: CategoryField[] = [];
  for (const cat of STANDARD_CATEGORIES) {
    for (const field of cat.fields) {
      const anchor = field.bodyAnchor ?? field.id;
      if (seenAnchors.has(anchor)) continue;
      seenAnchors.add(anchor);
      collected.push(field);
    }
  }
  return collected;
})();

function filterReferenceForFigure(fields: ReadonlyArray<CategoryField>, figure: FigureKind): CategoryField[] {
  return fields.filter((field) => {
    const anchor = field.bodyAnchor ?? field.id;
    if (figure === 'male' && (anchor === 'bust' || anchor === 'under_bust' || anchor === 'skirt_length')) {
      return false;
    }
    if (figure === 'female' && anchor === 'chest') {
      return false;
    }
    return true;
  });
}

function layoutSideLabels<T extends { meta: GuideMeta }>(items: T[], minGap = 24, minY = 26, maxY = 414): Array<T & { resolvedY: number }> {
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
  if (customerGender === 'male') return 'male';
  if (customerGender === 'female') return 'female';
  if (category?.gender === 'male') return 'male';
  return 'female';
}

function FemaleCroquis() {
  return (
    <g aria-hidden="true">
      {/* Head & neck */}
      <ellipse cx={170} cy={44} rx={15} ry={20} fill={colors.surface} stroke={colors.ink} strokeWidth={1.5} />
      <path d="M161 52 Q170 57 179 52" fill="none" stroke={colors.inkSubtle} strokeWidth={0.9} />
      {/* Torso + neck + shoulders silhouette */}
      <path
        d="M162 63 L161 78 L132 92 C136 108 139 114 136 128 C135 135 141 141 143 146 C146 155 146 162 146 168 C142 182 130 192 128 206 C127 216 142 222 170 222 C198 222 213 216 212 206 C210 192 198 182 194 168 C194 162 194 155 197 146 C199 141 205 135 204 128 C201 114 204 108 208 92 L179 78 L178 63"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      {/* Left arm */}
      <path
        d="M132 92 L119 152 L110 206 L107 222 C108 225 112 225 114 221 L118 207 L127 154 L138 114"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      {/* Right arm */}
      <path
        d="M208 92 L221 152 L230 206 L233 222 C232 225 228 225 226 221 L222 207 L213 154 L202 114"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      {/* Left leg */}
      <path
        d="M128 206 C128 232 132 252 139 304 C136 332 137 354 144 396 L138 413 C137 416 144 417 154 414 L156 396 C156 356 158 332 157 304 C159 266 164 242 170 222"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      {/* Right leg */}
      <path
        d="M212 206 C212 232 208 252 201 304 C204 332 203 354 196 396 L202 413 C203 416 196 417 186 414 L184 396 C184 356 182 332 183 304 C181 266 176 242 170 222"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      {/* Feminine anatomical contour lines: collarbones, bust cups, center plumb */}
      <path d="M161 81 Q148 86 138 91 M179 81 Q192 86 202 91" fill="none" stroke={colors.inkSubtle} strokeWidth={0.9} />
      <path
        d="M142 126 Q155 139 167 128 M173 128 Q185 139 198 126"
        fill="none"
        stroke={colors.inkMuted}
        strokeWidth={1.1}
        strokeLinecap="round"
      />
      <line x1={170} y1={78} x2={170} y2={220} stroke={colors.borderStrong} strokeWidth={0.8} strokeDasharray="2 3" />
      <path d="M144 304 Q148 307 152 304 M188 304 Q192 307 196 304" fill="none" stroke={colors.inkSubtle} strokeWidth={0.9} />
    </g>
  );
}

function MaleCroquis() {
  return (
    <g aria-hidden="true">
      {/* Head */}
      <path
        d="M154 40 C154 27 161 21 170 21 C179 21 186 27 186 40 C186 53 180 62 170 63 C160 62 154 53 154 40 Z"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.5}
      />
      {/* Torso + broad shoulders + neck */}
      <path
        d="M158 60 L156 77 L122 90 C126 105 129 114 130 124 C132 138 136 150 140 168 C139 180 137 190 136 202 C136 214 148 220 170 220 C192 220 204 214 204 202 C203 190 201 180 200 168 C204 150 208 138 210 124 C211 114 214 105 218 90 L184 77 L182 60"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      {/* Left arm */}
      <path
        d="M122 90 L114 126 L109 154 L103 208 L100 225 C102 228 107 227 109 223 L113 209 L121 156 L130 116"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      {/* Right arm */}
      <path
        d="M218 90 L226 126 L231 154 L237 208 L240 225 C238 228 233 227 231 223 L227 209 L219 156 L210 116"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      {/* Left leg */}
      <path
        d="M136 202 C133 230 134 252 139 304 C136 332 137 356 143 396 L136 413 C135 416 144 417 155 414 L157 396 C158 356 159 332 159 304 C161 268 164 242 170 220"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      {/* Right leg */}
      <path
        d="M204 202 C207 230 206 252 201 304 C204 332 203 356 197 396 L204 413 C205 416 196 417 185 414 L183 396 C182 356 181 332 181 304 C179 268 176 242 170 220"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      {/* Masculine anatomical contour lines: trapezius, pectoral chest lines, center plumb */}
      <path d="M156 77 Q140 84 126 90 M184 77 Q200 84 214 90" fill="none" stroke={colors.inkSubtle} strokeWidth={0.9} />
      <path
        d="M138 122 Q154 130 168 124 M172 124 Q186 130 202 122"
        fill="none"
        stroke={colors.inkMuted}
        strokeWidth={1.1}
        strokeLinecap="round"
      />
      <line x1={170} y1={76} x2={170} y2={218} stroke={colors.borderStrong} strokeWidth={0.8} strokeDasharray="2 3" />
      <path d="M144 304 Q149 307 154 304 M186 304 Q191 307 196 304" fill="none" stroke={colors.inkSubtle} strokeWidth={0.9} />
    </g>
  );
}

function GuideOverlay({ guide, active }: { guide: GuideMeta['guide']; active: boolean }) {
  const stroke = active ? colors.primary : colors.primaryDeep;
  const opacity = active ? 1 : 0.32;
  const strokeWidth = active ? 2.2 : 1.1;

  if (guide.kind === 'band') {
    const sag = guide.sag ?? 5;
    const midX = (guide.x1 + guide.x2) / 2;
    return (
      <g opacity={opacity} aria-hidden="true">
        <path
          d={`M ${guide.x1} ${guide.y} Q ${midX} ${guide.y - sag * 0.75} ${guide.x2} ${guide.y}`}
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

export function BodyDiagram({ visible, onClose, category, customerGender, onSelect }: Props) {
  const [figure, setFigure] = useState<FigureKind>(() => defaultFigureFor(customerGender, category));
  const [scope, setScope] = useState<ScopeMode>(() =>
    category && category.fields.filter((f) => !f.archivedAt).length > 0 ? 'garment' : 'all',
  );
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);

  const garmentFields = useMemo(
    () =>
      [...(category?.fields ?? [])]
        .filter((field) => !field.archivedAt)
        .sort((a, b) => a.order - b.order),
    [category],
  );

  useEffect(() => {
    if (!visible) return;
    setFigure(defaultFigureFor(customerGender, category));
    setScope(garmentFields.length > 0 ? 'garment' : 'all');
    setSelectedFieldId(garmentFields[0]?.id ?? null);
  }, [visible, customerGender, category, garmentFields]);

  const activeFields = useMemo(() => {
    if (scope === 'all' || garmentFields.length === 0) {
      return filterReferenceForFigure(FULL_REFERENCE_FIELDS, figure);
    }
    return garmentFields;
  }, [scope, garmentFields, figure]);

  const guidesMap = figure === 'female' ? FEMALE_GUIDES : MALE_GUIDES;

  const anchored = useMemo(() => {
    return activeFields
      .map((field) => {
        const anchorKey = field.bodyAnchor ?? field.id;
        const meta = guidesMap[anchorKey];
        if (!meta) return null;
        return { field, anchorKey, meta };
      })
      .filter((entry): entry is { field: CategoryField; anchorKey: string; meta: GuideMeta } => Boolean(entry));
  }, [activeFields, guidesMap]);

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

  const selectedIsInGarment = Boolean(
    selectedEntry && garmentFields.some((f) => f.id === selectedEntry.field.id),
  );

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Measurement schematic"
      subtitle="Switch between Female and Male figures and tap any label to see where to measure."
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
        <SegmentedTabs
          accessibilityLabel="Body figure schematic"
          value={figure}
          onChange={(next) => setFigure(next)}
          options={[
            { value: 'female', label: 'Female' },
            { value: 'male', label: 'Male' },
          ]}
        />

        {garmentFields.length > 0 ? (
          <SegmentedTabs
            accessibilityLabel="Measurement scope"
            value={scope}
            onChange={(next) => setScope(next)}
            options={[
              { value: 'garment', label: category?.name ?? 'This garment' },
              { value: 'all', label: 'All body parts' },
            ]}
          />
        ) : null}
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
          viewBox="0 0 340 440"
          style={{ width: '100%', maxWidth: 360, height: 'auto' }}
          role="img"
          aria-label={`${figure === 'female' ? 'Female' : 'Male'} body measurement schematic`}
        >
          {figure === 'female' ? <FemaleCroquis /> : <MaleCroquis />}

          {/* Draw inactive guides underneath, then active guide on top */}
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
            const elbowX = isLeft ? 94 : 246;
            const textAnchorX = isLeft ? 88 : 252;

            return (
              <g
                key={item.field.id}
                style={{ cursor: 'pointer' }}
                onClick={() => setSelectedFieldId(item.field.id)}
              >
                <polyline
                  points={`${item.meta.point.x},${item.meta.point.y} ${elbowX},${item.resolvedY} ${textAnchorX},${item.resolvedY}`}
                  fill="none"
                  stroke={isSelected ? colors.primary : colors.borderStrong}
                  strokeWidth={isSelected ? 1.6 : 0.9}
                  strokeDasharray={isSelected ? undefined : '2 2'}
                />
                <circle
                  cx={item.meta.point.x}
                  cy={item.meta.point.y}
                  r={isSelected ? 4.5 : 3}
                  fill={isSelected ? colors.primary : colors.surface}
                  stroke={isSelected ? colors.surface : colors.primaryDeep}
                  strokeWidth={1.5}
                />
                {/* Invisible generous hit area for touch ergonomics */}
                <rect
                  x={isLeft ? 2 : 244}
                  y={item.resolvedY - 12}
                  width={92}
                  height={24}
                  rx={4}
                  fill={isSelected ? colors.primaryTint : 'transparent'}
                  stroke={isSelected ? colors.primary : 'none'}
                  strokeWidth={isSelected ? 1 : 0}
                />
                <text
                  x={isLeft ? 86 : 254}
                  y={item.resolvedY + 3.5}
                  textAnchor={isLeft ? 'end' : 'start'}
                  fill={isSelected ? colors.primaryDeep : colors.ink}
                  fontSize={9.5}
                  fontWeight={isSelected ? 700 : 500}
                  fontFamily="inherit"
                >
                  {item.field.label}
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
              {figure === 'female' ? 'Female guide' : 'Male guide'}
            </AppText>
          </div>
          <AppText variant="caption" color={colors.ink}>
            {selectedEntry.field.hint ?? PLAIN_HELP[selectedEntry.anchorKey] ?? `Measure ${selectedEntry.field.label.toLowerCase()} cleanly without pulling too tight.`}
          </AppText>
          {onSelect && selectedIsInGarment ? (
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
          maxHeight: 170,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        {activeFields.map((field) => {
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
                {field.label}
              </AppText>
              <AppText variant="caption" color={colors.inkSubtle}>
                {field.hint ?? PLAIN_HELP[anchorKey] ?? field.group}
              </AppText>
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}
