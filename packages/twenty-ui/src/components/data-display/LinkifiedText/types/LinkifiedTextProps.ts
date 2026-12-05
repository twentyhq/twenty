import { type useRender } from '@base-ui/react/use-render';

export type LinkifiedTextProps = Omit<
  useRender.ComponentProps<'span'>,
  'children'
> & {
  children?: string | null;
};
