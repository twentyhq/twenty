import { type ReactNode } from 'react';

import { type InputProps } from '@ui/primitives/input/Input/types/InputProps';

export type TextInputProps = Omit<InputProps, 'variant'> & {
  label?: ReactNode;
  description?: ReactNode;
  error?: string;
};
