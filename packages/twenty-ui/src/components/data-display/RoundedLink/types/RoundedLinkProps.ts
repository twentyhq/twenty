import { type useRender } from '@base-ui/react/use-render';

export type RoundedLinkProps = Omit<
  useRender.ComponentProps<'a'>,
  'children' | 'color' | 'href'
> & {
  href: string;
  children?: string;
  color?: 'primary' | 'secondary';
};
