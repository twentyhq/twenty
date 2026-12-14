import { type useRender } from '@base-ui/react/use-render';
import { type ReactNode } from 'react';

import { type AvatarShape } from '@ui/primitives/data-display/Avatar/types/AvatarShape';
import { type AvatarSize } from '@ui/primitives/data-display/Avatar/types/AvatarSize';

export type AvatarGroupProps = Omit<
  useRender.ComponentProps<'div'>,
  'children'
> & {
  avatars: ReactNode[];
  maxVisible?: number;
  total?: number;
  renderOverflow?: (hiddenCount: number) => ReactNode;
  overflowShape?: AvatarShape;
  overflowSize?: AvatarSize;
  overlap?: 'left' | 'right';
  overlapOffset?: string;
};
