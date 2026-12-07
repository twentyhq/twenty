import { type useRender } from '@base-ui/react/use-render';

export type AutoLinkTextProps = Omit<
  useRender.ComponentProps<'span'>,
  'children'
> & {
  children: string;
};
