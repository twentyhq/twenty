import { type TextInputSize } from '@/ui/input/types/TextInputSize';
import { themeCssVariables } from 'twenty-ui/theme';

export const TEXT_INPUT_HEIGHT = {
  xs: themeCssVariables.component.height[20],
  sm: themeCssVariables.component.height[24],
  md: themeCssVariables.component.height[28],
  lg: themeCssVariables.component.height[32],
} satisfies Record<TextInputSize, string>;
