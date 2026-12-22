import { type InputProps } from '@ui/primitives/input/Input/types/InputProps';

export type FilterChipInputProps = Omit<
  InputProps,
  'variant' | 'size' | 'hasFocusRing' | 'value'
> & {
  value: string;
};
