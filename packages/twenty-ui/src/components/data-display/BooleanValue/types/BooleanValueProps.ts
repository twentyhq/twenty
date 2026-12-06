import { type useRender } from '@base-ui/react/use-render';
import { type ReactNode } from 'react';

export type BooleanValueProps = Omit<
  useRender.ComponentProps<'span'>,
  'children'
> & {
  value: boolean | null | undefined;
  trueLabel?: ReactNode;
  falseLabel?: ReactNode;
};
