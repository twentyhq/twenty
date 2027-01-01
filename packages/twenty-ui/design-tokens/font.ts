import { COLOR_TOKENS } from './color';
import { GRAY_SCALE_TOKENS } from './grayScale';
import { token } from './token';
export const FONT_TOKENS = {
  color: {
    primary: GRAY_SCALE_TOKENS.gray12,
    secondary: GRAY_SCALE_TOKENS.gray11,
    tertiary: GRAY_SCALE_TOKENS.gray9,
    light: GRAY_SCALE_TOKENS.gray8,
    extraLight: GRAY_SCALE_TOKENS.gray7,
    inverted: GRAY_SCALE_TOKENS.gray1,
    onAccent: token('color(display-p3 1 1 1)'),
    danger: COLOR_TOKENS.red,
  },
  size: {
    xxs: token('8px'),
    xs: token('11px'),
    sm: token('12px'),
    md: token('13px'),
    lg: token('16px'),
    xl: token('20px'),
    xxl: token('24px'),
  },
  weight: {
    regular: token('400', { unit: 'number' }),
    medium: token('500', { unit: 'number' }),
    semiBold: token('600', { unit: 'number' }),
  },
  family: token('Inter, sans-serif'),
};
