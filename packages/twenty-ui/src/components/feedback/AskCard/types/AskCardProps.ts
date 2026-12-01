import { type useRender } from '@base-ui/react/use-render';
import { type ReactNode } from 'react';

import { type AskCardContentVariant } from './AskCardContentVariant';

export type AskCardProps = Omit<useRender.ComponentProps<'div'>, 'title'> & {
  title?: ReactNode;
  icon?: ReactNode;
  titleEndElement?: ReactNode;
  headerEndElement?: ReactNode;
  description?: ReactNode;
  isTitleTruncated?: boolean;
  contentVariant?: AskCardContentVariant;
  outcome?: ReactNode;
  hint?: ReactNode;
  actions?: ReactNode;
  isPadded?: boolean;
};
