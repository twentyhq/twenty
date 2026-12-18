const isVerticallyScrollable = ({ scrollHeight, clientHeight }: HTMLElement) =>
  scrollHeight > clientHeight;

export const restoreScrollTopWhenScrollable = ({
  scrollWrapperElement,
  scrollTop,
}: {
  scrollWrapperElement: HTMLElement;
  scrollTop: number;
}) => {
  const tryRestoreScrollTop = () => {
    if (!isVerticallyScrollable(scrollWrapperElement)) {
      animationFrameId = requestAnimationFrame(tryRestoreScrollTop);
      return;
    }

    scrollWrapperElement.scrollTo({ top: scrollTop });
  };

  let animationFrameId = requestAnimationFrame(tryRestoreScrollTop);

  return () => cancelAnimationFrame(animationFrameId);
};
