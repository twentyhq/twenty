import { FONT_TOKENS } from './font';
import { token } from './token';

// Named after where the text sits. Each name carries its line height, in
// pixels, so a component reads both from one place. Titles also carry their
// weight; reading text leaves it to the component.
export const TEXT_TOKENS = {
  display: {
    size: FONT_TOKENS.size.xxl,
    weight: FONT_TOKENS.weight.semiBold,
    lineHeight: token('26px'),
  },
  title: {
    size: FONT_TOKENS.size.xl,
    weight: FONT_TOKENS.weight.semiBold,
    lineHeight: token('24px'),
  },
  page: {
    size: FONT_TOKENS.size.lg,
    weight: FONT_TOKENS.weight.semiBold,
    lineHeight: token('20px'),
  },
  section: {
    size: FONT_TOKENS.size.md,
    weight: FONT_TOKENS.weight.semiBold,
    lineHeight: token('16px'),
  },
  // One line, text that wraps, long reading such as chat messages.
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
