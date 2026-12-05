import { type useRender } from '@base-ui/react/use-render';

export type TextLinkProps = Omit<useRender.ComponentProps<'a'>, 'href'> & {
  href: string;
  maxWidth?: number | string;
};
