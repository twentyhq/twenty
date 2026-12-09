import { type useRender } from '@base-ui/react/use-render';

import { type ThemeColor } from '@ui/theme';

export type ColorSampleProps = useRender.ComponentProps<'div'> & {
  colorName: ThemeColor;
  color?: string;
};
