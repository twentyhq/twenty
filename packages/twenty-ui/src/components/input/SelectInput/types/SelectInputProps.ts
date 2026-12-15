import { type ReactNode } from 'react';

import { type SelectTriggerProps } from '@ui/primitives/input/Select/types/SelectTriggerProps';

import { type SelectInputOption } from './SelectInputOption';

export type SelectInputProps<TValue extends string = string> = Omit<
  SelectTriggerProps,
  'children' | 'value' | 'defaultValue'
> & {
  label?: ReactNode;
  description?: ReactNode;
  error?: string;
  options: readonly SelectInputOption<TValue>[];
  value?: TValue | null;
  defaultValue?: TValue | null;
  onValueChange?: (value: TValue) => void;
  placeholder?: string;
  name?: string;
};
