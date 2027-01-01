import { type ButtonGroupProps } from '@ui/primitives/input/ButtonGroup/types/ButtonGroupProps';

export type FilterChipRootProps = Omit<
  ButtonGroupProps,
  'variant' | 'size' | 'color' | 'attached' | 'framed'
> & {
  color?: 'neutral' | 'danger';
};
