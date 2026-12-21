import { type ReactNode } from 'react';

import { type TextareaProps } from '@ui/primitives/input/Textarea/types/TextareaProps';

export type TextAreaProps = Omit<TextareaProps, 'variant'> & {
  label?: ReactNode;
  description?: ReactNode;
  error?: string;
};
