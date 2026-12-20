import { ACCENT_TOKENS } from './accent';
import { CONTROL_TOKENS } from './control';
import { token } from './token';

export const BUTTONS_TOKENS = {
  height: {
    xs: CONTROL_TOKENS.height.xs,
    sm: CONTROL_TOKENS.height.sm,
    md: CONTROL_TOKENS.height.lg,
  },
  secondaryTextColor: token(ACCENT_TOKENS.accent11.dark),
};
