import { type useRender } from '@base-ui/react/use-render';
import { type ReactNode } from 'react';

import { type TintedIconTileShape } from './TintedIconTileShape';
import { type TintedIconTileSize } from './TintedIconTileSize';

export type TintedIconTileProps = Omit<
  useRender.ComponentProps<'div'>,
  'children' | 'color'
> & {
  icon: ReactNode;
  backgroundColor?: string | null;
  iconColor?: string | null;
  size?: TintedIconTileSize;
  shape?: TintedIconTileShape;
};
