import { type LightButtonProps } from '@ui/components/input/LightButton/types/LightButtonProps';

export type FilterChipSegmentProps = Omit<
  LightButtonProps,
  'color' | 'emphasis'
>;
