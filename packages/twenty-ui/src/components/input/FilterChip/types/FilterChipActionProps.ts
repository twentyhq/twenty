import { type ReactNode } from 'react';

import { type LightIconButtonProps } from '@ui/components/input/LightIconButton/types/LightIconButtonProps';

export type FilterChipActionProps = Omit<
  LightIconButtonProps,
  'children' | 'emphasis' | 'aria-label'
> & {
  'aria-label': string;
  children: ReactNode;
};
