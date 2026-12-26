import { FONT_TOKENS } from './font';
import { token } from './token';

export const TEXT_TOKENS = {
  body: {
    size: FONT_TOKENS.size.md,
    lineHeight: token('16px'),
    lineHeightParagraph: token('20px'),
    lineHeightReading: token('24px'),
  },
  description: { size: FONT_TOKENS.size.sm, lineHeight: token('16px') },
  caption: { size: FONT_TOKENS.size.xs, lineHeight: token('14px') },
  micro: { size: FONT_TOKENS.size.xxs, lineHeight: token('10px') },
  lineHeight: {
    lg: token('1.5', { unit: 'number' }),
    md: token('1.1', { unit: 'number' }),
  },
  iconSizeMedium: token('16', { unit: 'number' }),
  iconSizeSmall: token('14', { unit: 'number' }),
  iconStrikeLight: token('1.6', { unit: 'number' }),
  iconStrikeMedium: token('2', { unit: 'number' }),
  iconStrikeBold: token('2.5', { unit: 'number' }),
};
