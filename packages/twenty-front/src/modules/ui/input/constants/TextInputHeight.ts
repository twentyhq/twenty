import { type TextInputSize } from '@/ui/input/types/TextInputSize';
import { themeCssVariables } from 'twenty-ui/theme';

export const TEXT_INPUT_HEIGHT = {
  xs: themeCssVariables.control.height[20],
  sm: themeCssVariables.control.height[24],
  md: themeCssVariables.control.height[28],
  lg: themeCssVariables.control.height[32],
} satisfies Record<TextInputSize, string>;
