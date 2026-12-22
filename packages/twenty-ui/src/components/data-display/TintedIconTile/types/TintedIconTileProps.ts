import { type useRender } from '@base-ui/react/use-render';
import { type ReactNode } from 'react';

export type TintedIconTileProps = Omit<
  useRender.ComponentProps<'div'>,
  'children' | 'color'
> & {
  icon: ReactNode;
  backgroundColor?: string | null;
  iconColor?: string | null;
};
