import type { ColorValue } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

/**
 * Five tab icons only — geometry derived from Lucide (ISC licence).
 * A full icon library pulled 2.2 MB into the tab bundle; these cost ~2 KB total.
 */

export interface IconProps {
  size?: number;
  color?: ColorValue;
  strokeWidth?: number;
}

function base({ size = 24, color = '#000', strokeWidth = 2 }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
}

export function HomeIcon(props: IconProps) {
  return (
    <Svg {...base(props)}>
      <Path d="M3 10.5 12 3l9 7.5" />
      <Path d="M5 9.5V21h14V9.5" />
      <Path d="M9.5 21v-6h5v6" />
    </Svg>
  );
}

export function CustomersIcon(props: IconProps) {
  return (
    <Svg {...base(props)}>
      <Path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <Circle cx="9" cy="7" r="4" />
      <Path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <Path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </Svg>
  );
}

export function ProjectsIcon(props: IconProps) {
  return (
    <Svg {...base(props)}>
      <Path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.9 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
      <Path d="M8 10v4" />
      <Path d="M12 10v2" />
      <Path d="M16 10v6" />
    </Svg>
  );
}

export function DueIcon(props: IconProps) {
  return (
    <Svg {...base(props)}>
      <Path d="M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5" />
      <Path d="M16 2v4" />
      <Path d="M8 2v4" />
      <Path d="M3 10h5" />
      <Circle cx="17" cy="17" r="5" />
      <Path d="M17 14.5V17l1.8 1.2" />
    </Svg>
  );
}

export function SettingsIcon(props: IconProps) {
  return (
    <Svg {...base(props)}>
      <Circle cx="12" cy="12" r="3" />
      <Path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6h.09A1.65 1.65 0 0 0 10 3.09V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </Svg>
  );
}
export function SearchIcon(props: IconProps) {
  return (
    <Svg {...base(props)}>
      <Circle cx="11" cy="11" r="7" />
      <Path d="m20 20-3.6-3.6" />
    </Svg>
  );
}

export function TemplatesIcon(props: IconProps) {
  return (
    <Svg {...base(props)}>
      <Path d="M4 5h16a1 1 0 0 1 1 1v4H3V6a1 1 0 0 1 1-1Z" />
      <Path d="M3 10v8a1 1 0 0 0 1 1h6V10" />
      <Path d="M14 10v9h6a1 1 0 0 0 1-1v-8" />
    </Svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <Svg {...base(props)}>
      <Path d="M18 6 6 18" />
      <Path d="m6 6 12 12" />
    </Svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <Svg {...base(props)}>
      <Path d="m20 6-11 11-5-5" />
    </Svg>
  );
}

/* ---------------------------------------------------------------------------
 * Landing glyphs — paths taken from the client reference (26 Nov 2026) so the
 * icons sit in the same visual family as the emblem: 24px single-stroke for
 * chrome, 28px filled/outline for the measurement card.
 * ------------------------------------------------------------------------- */

/** Solid silhouettes (trust row, avatar). */
function filled({ size = 21, color = '#000' }: IconProps) {
  return { width: size, height: size, viewBox: '0 0 24 24', fill: color } as const;
}

/** 28px measurement glyphs share one stroke spec. */
function base28({ size = 28, color = '#000', strokeWidth = 1.8 }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: '0 0 28 28',
    fill: 'none',
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
}

export function MenuIcon(props: IconProps) {
  return (
    <Svg {...base({ strokeWidth: 2.2, ...props })}>
      <Path d="M3 6.5h18" />
      <Path d="M3 12h18" />
      <Path d="M3 17.5h18" />
    </Svg>
  );
}

export function BellIcon(props: IconProps) {
  return (
    <Svg {...base(props)}>
      <Path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <Path d="M13.7 21a2 2 0 0 1-3.4 0" />
    </Svg>
  );
}

export function HelpIcon(props: IconProps) {
  return (
    <Svg {...base(props)}>
      <Circle cx="12" cy="12" r="9" />
      <Path d="M9.1 9a3 3 0 1 1 4.2 2.8c-.8.4-1.3 1.1-1.3 2" />
      <Path d="M12 17h.01" />
    </Svg>
  );
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <Svg {...base({ strokeWidth: 2.5, ...props })}>
      <Path d="m9 18 6-6-6-6" />
    </Svg>
  );
}

export function RocketIcon(props: IconProps) {
  return (
    <Svg {...base({ strokeWidth: 1.9, ...props })}>
      <Path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
      <Path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
      <Path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
      <Path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
    </Svg>
  );
}

export function EyeIcon(props: IconProps) {
  return (
    <Svg {...base(props)}>
      <Path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <Circle cx="12" cy="12" r="3" />
    </Svg>
  );
}

export function CalendarIcon(props: IconProps) {
  return (
    <Svg {...base(props)}>
      <Rect x="3" y="4" width="18" height="18" rx="2" />
      <Path d="M16 2v4" />
      <Path d="M8 2v4" />
      <Path d="M3 10h18" />
    </Svg>
  );
}

export function ScissorsIcon(props: IconProps) {
  return (
    <Svg {...base(props)}>
      <Circle cx="6" cy="6" r="3" />
      <Circle cx="6" cy="18" r="3" />
      <Path d="M20 4 8.12 15.88" />
      <Path d="m14.47 14.48 5.53 5.52" />
      <Path d="M8.12 8.12 12 12" />
    </Svg>
  );
}

export function ShieldCheckFilledIcon(props: IconProps) {
  return (
    <Svg {...filled(props)}>
      <Path d="M12 2L4 5.5V11.5C4 16.8 7.4 21.7 12 23C16.6 21.7 20 16.8 20 11.5V5.5L12 2ZM10.5 16.2L6.8 12.5L8.2 11.1L10.5 13.4L15.8 8.1L17.2 9.5L10.5 16.2Z" />
    </Svg>
  );
}

export function BoltFilledIcon(props: IconProps) {
  return (
    <Svg {...filled({ size: 19, ...props })}>
      <Path d="M13 2L4.5 13.5H11.5L10.5 22L19.5 10.5H12.5L13 2Z" />
    </Svg>
  );
}

export function LockFilledIcon(props: IconProps) {
  return (
    <Svg {...filled({ size: 19, ...props })}>
      <Path d="M17 9H16V7C16 4.79 14.21 3 12 3C9.79 3 8 4.79 8 7V9H7C5.9 9 5 9.9 5 11V19C5 20.1 5.9 21 7 21H17C18.1 21 19 20.1 19 19V11C19 9.9 18.1 9 17 9ZM12 16.5C11.17 16.5 10.5 15.83 10.5 15C10.5 14.17 11.17 13.5 12 13.5C12.83 13.5 13.5 14.17 13.5 15C13.5 15.83 12.83 16.5 12 16.5ZM14.1 9H9.9V7C9.9 5.84 10.84 4.9 12 4.9C13.16 4.9 14.1 5.84 14.1 7V9Z" />
    </Svg>
  );
}

export function UserFilledIcon(props: IconProps) {
  return (
    <Svg {...filled({ size: 28, ...props })}>
      <Circle cx="12" cy="8" r="4" />
      <Path d="M4.5 19.5C4.5 16.2 7.8 14 12 14C16.2 14 19.5 16.2 19.5 19.5C19.5 20.1 19.1 20.5 18.5 20.5H5.5C4.9 20.5 4.5 20.1 4.5 19.5Z" />
    </Svg>
  );
}

/** Measurement card: bust = dress form, waist = rolled tape, hip = outline, ruler. */
export function MannequinIcon(props: IconProps) {
  return (
    <Svg {...filled({ size: 28, ...props })} viewBox="0 0 28 28">
      <Rect x="12.5" y="2" width="3" height="2" rx="1" />
      <Path d="M12.2 4.5H15.8L16.3 6.8C18.5 7.7 20.5 8.8 20.5 10.3C20.5 11.7 19.1 13.7 18.4 15.6C17.8 17.2 17.7 18.8 18.6 20.7C19.6 22.8 20.2 25 19.2 26H8.8C7.8 25 8.4 22.8 9.4 20.7C10.3 18.8 10.2 17.2 9.6 15.6C8.9 13.7 7.5 11.7 7.5 10.3C7.5 8.8 9.5 7.7 11.7 6.8L12.2 4.5Z" />
    </Svg>
  );
}

export function TapeRollIcon(props: IconProps) {
  return (
    <Svg {...base28(props)}>
      <Path d="M5.5 9.5C5.5 7.74 8.86 6.3 13 6.3C17.14 6.3 20.5 7.74 20.5 9.5C20.5 11.26 17.14 12.7 13 12.7C8.86 12.7 5.5 11.26 5.5 9.5Z" />
      <Path d="M9.8 9.5C9.8 8.84 11.23 8.3 13 8.3C14.77 8.3 16.2 8.84 16.2 9.5C16.2 10.16 14.77 10.7 13 10.7C11.23 10.7 9.8 10.16 9.8 9.5Z" />
      <Path d="M5.5 9.5V16.5C5.5 18.3 8.9 19.7 13 19.7H23V14.5H16.5" />
      <Path d="M20.5 9.5V14.5" />
      <Path d="M9 17.2V19.2M12 17.5V19.5M15 17.5V19.5M18 17.5V19.5M21 17.5V19.5" strokeWidth={1.4} />
      <Path d="M13 19.7V23.5" />
    </Svg>
  );
}

export function HipOutlineIcon(props: IconProps) {
  return (
    <Svg {...base28(props)}>
      <Path d="M8.5 5.5C8.5 8 7.5 10.2 6.5 12.5C5.2 15.5 5.4 19 6.5 22.5" />
      <Path d="M19.5 5.5C19.5 8 20.5 10.2 21.5 12.5C22.8 15.5 22.6 19 21.5 22.5" />
      <Path d="M8.2 9.5C11.8 10.8 16.2 10.8 19.8 9.5" />
      <Path d="M6.8 13.5C10.5 14.5 12.5 17.5 13.2 21.5" />
      <Path d="M21.2 13.5C17.5 14.5 15.5 17.5 14.8 21.5" />
    </Svg>
  );
}

export function RulerDiagonalIcon(props: IconProps) {
  return (
    <Svg {...base28(props)}>
      <Rect x="4" y="11.5" width="20" height="5.5" rx="1.2" transform="rotate(-45 14 14)" />
      <Path d="M10.2 15.2 11.8 16.8" />
      <Path d="M12.8 12.6 14.4 14.2" />
      <Path d="M15.4 10 17 11.6" />
      <Path d="M18 7.4 19.6 9" />
    </Svg>
  );
}


