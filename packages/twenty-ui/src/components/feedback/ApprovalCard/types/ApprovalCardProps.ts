import { type useRender } from '@base-ui/react/use-render';
import { type ReactNode } from 'react';

export type ApprovalCardProps = Omit<
  useRender.ComponentProps<'div'>,
  'title'
> & {
  title: ReactNode;
  icon?: ReactNode;
  hint?: ReactNode;
  actions: ReactNode;
  isContentBoxed?: boolean;
};
