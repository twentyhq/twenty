export const restoreScrollTopWhenScrollable = ({
  scrollWrapperElement,
  scrollTop,
}: {
  scrollWrapperElement: Pick<
    HTMLElement,
    'scrollHeight' | 'clientHeight' | 'scrollTo'
  >;
  scrollTop: number;
}) => {
  const tryRestoreScrollTop = () => {
    const isVerticallyScrollable =
      scrollWrapperElement.scrollHeight > scrollWrapperElement.clientHeight;

    if (!isVerticallyScrollable) {
      animationFrameId = requestAnimationFrame(tryRestoreScrollTop);
      return;
    }

    scrollWrapperElement.scrollTo({ top: scrollTop });
  };

  let animationFrameId = requestAnimationFrame(tryRestoreScrollTop);

  return () => cancelAnimationFrame(animationFrameId);
};
