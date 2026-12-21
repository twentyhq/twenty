import { FONT_TOKENS } from './font';
import { token } from './token';

// Named after where the text sits. Titles carry their weight; reading text
// leaves it to the component.
export const TEXT_TOKENS = {
  display: { size: FONT_TOKENS.size.xxl, weight: FONT_TOKENS.weight.semiBold },
  title: { size: FONT_TOKENS.size.xl, weight: FONT_TOKENS.weight.semiBold },
  page: { size: FONT_TOKENS.size.lg, weight: FONT_TOKENS.weight.semiBold },
  section: { size: FONT_TOKENS.size.md, weight: FONT_TOKENS.weight.semiBold },
  body: { size: FONT_TOKENS.size.md },
  description: { size: FONT_TOKENS.size.sm },
  caption: { size: FONT_TOKENS.size.xs },
  micro: { size: FONT_TOKENS.size.xxs },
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
