import { useRender } from '@base-ui/react/use-render';

export const RoundedLinkAnchor = ({
  render,
  ref,
  ...props
}: useRender.ComponentProps<'a'>) =>
  useRender({ defaultTagName: 'a', render, ref, props });
