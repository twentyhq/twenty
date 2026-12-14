import { type InputSize } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

export const TEXT_INPUT_HEIGHT = {
  sm: themeCssVariables.control.height[24],
  md: themeCssVariables.control.height[32],
} satisfies Record<InputSize, string>;
