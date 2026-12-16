import { useRender } from '@base-ui/react/use-render';

export const ChipLinkAnchor = ({
  render,
  ref,
  ...props
}: useRender.ComponentProps<'a'>) =>
  useRender({ defaultTagName: 'a', render, ref, props });
