import { ACCENT_TOKENS } from './accent';
import { COMPONENT_TOKENS } from './component';
import { token } from './token';

export const BUTTONS_TOKENS = {
  height: {
    xs: COMPONENT_TOKENS.height.xs,
    sm: COMPONENT_TOKENS.height.sm,
    md: COMPONENT_TOKENS.height.lg,
  },
  secondaryTextColor: token(ACCENT_TOKENS.accent11.dark),
};
