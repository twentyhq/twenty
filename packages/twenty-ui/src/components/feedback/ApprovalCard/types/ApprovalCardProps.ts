import { type useRender } from '@base-ui/react/use-render';
import { type ReactNode } from 'react';

import { type ApprovalCardContentVariant } from './ApprovalCardContentVariant';

export type ApprovalCardProps = Omit<
  useRender.ComponentProps<'div'>,
  'title'
> & {
  title?: ReactNode;
  icon?: ReactNode;
  headerAction?: ReactNode;
  contentVariant?: ApprovalCardContentVariant;
  hint?: ReactNode;
  actions?: ReactNode;
};
