import { FONT_TOKENS } from './font';
import { token } from './token';

export const HEADING_TOKENS = {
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
};
