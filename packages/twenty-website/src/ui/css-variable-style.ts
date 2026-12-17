import { type CSSProperties } from 'react';

type CssVariableStyle = CSSProperties &
  Partial<Record<`--${string}`, string | number>>;

export const cssVariableStyle = (style: CssVariableStyle): CssVariableStyle =>
  style;
