import type { CSSProperties, ReactNode } from 'react';

import {
  colors,
  fontFamily,
  fontWeights,
  typography,
  variantFont,
  type FontWeightToken,
  type TextVariant,
} from '@/theme';

type Props = {
  children?: ReactNode;
  variant?: TextVariant;
  weight?: FontWeightToken;
  color?: string;
  center?: boolean;
  /** Use for measurement values so digits align in columns. */
  tabular?: boolean;
  numberOfLines?: number;
  style?: CSSProperties;
  as?: 'p' | 'span' | 'h1' | 'h2' | 'h3' | 'div' | 'label';
  id?: string;
  role?: string;
  'aria-live'?: 'off' | 'polite' | 'assertive';
};

export function AppText({
  children,
  variant = 'body',
  weight,
  color = colors.ink,
  center,
  tabular,
  numberOfLines,
  style,
  as = 'span',
  ...rest
}: Props) {
  const tokenWeight = weight ?? variantFont[variant];
  const clampStyle: CSSProperties =
    numberOfLines === 1
      ? {
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }
      : numberOfLines && numberOfLines > 1
        ? {
            display: '-webkit-box',
            WebkitLineClamp: numberOfLines,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }
        : {};

  const mergedStyle: CSSProperties = {
    margin: 0,
    display: as === 'span' ? 'inline-block' : undefined,
    ...typography[variant],
    color,
    fontFamily: fontFamily[tokenWeight],
    fontWeight: fontWeights[tokenWeight],
    textAlign: center ? 'center' : undefined,
    fontVariantNumeric: tabular ? 'tabular-nums' : undefined,
    ...clampStyle,
    ...style,
  };

  const Tag = as;
  return (
    <Tag style={mergedStyle} {...rest}>
      {children}
    </Tag>
  );
}
