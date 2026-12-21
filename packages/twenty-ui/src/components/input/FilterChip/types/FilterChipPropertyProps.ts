import { type LightButtonProps } from '@ui/components/input/LightButton/types/LightButtonProps';

export type FilterChipPropertyProps = Omit<
  LightButtonProps,
  'color' | 'emphasis'
>;
