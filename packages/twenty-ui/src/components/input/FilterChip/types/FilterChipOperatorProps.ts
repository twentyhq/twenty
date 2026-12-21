import { type LightButtonProps } from '@ui/components/input/LightButton/types/LightButtonProps';

export type FilterChipOperatorProps = Omit<
  LightButtonProps,
  'color' | 'emphasis'
>;
