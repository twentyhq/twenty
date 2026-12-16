import { type InputSize } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

export const TEXT_INPUT_HEIGHT = {
  sm: themeCssVariables.input.height.sm,
  md: themeCssVariables.input.height.lg,
} satisfies Record<InputSize, string>;
