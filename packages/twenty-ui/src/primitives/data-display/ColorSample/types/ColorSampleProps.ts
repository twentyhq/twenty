import { type useRender } from '@base-ui/react/use-render';

import { type ThemeColor } from '@ui/theme';

import { type ColorSampleSize } from './ColorSampleSize';

export type ColorSampleProps = useRender.ComponentProps<'div'> & {
  colorName: ThemeColor;
  color?: string;
  size?: ColorSampleSize;
};
