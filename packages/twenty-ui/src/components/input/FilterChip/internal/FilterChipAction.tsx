import { LightIconButton } from '@ui/components/input/LightIconButton/LightIconButton';

import { type FilterChipActionProps } from '../types/FilterChipActionProps';

export const FilterChipAction = (props: FilterChipActionProps) => (
  <LightIconButton {...props} emphasis="subtle" />
);
