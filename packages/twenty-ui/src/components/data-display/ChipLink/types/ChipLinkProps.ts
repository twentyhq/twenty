import { type useRender } from '@base-ui/react/use-render';
import { type ReactNode } from 'react';

export type ChipLinkProps = Omit<
  useRender.ComponentProps<'a'>,
  'children' | 'color' | 'href'
> & {
  href: string;
  children?: string;
  color?: 'primary' | 'secondary';
  startElement?: ReactNode;
};
