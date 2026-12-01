import { getScrollBottomInPx } from '@/ui/utilities/scroll/utils/getScrollBottomInPx';

const BOTTOM_THRESHOLD_IN_PX = 8;

export const watchStickToBottomScroll = ({
  scrollContainerElement,
  scrollContentElement,
  scrollBehavior = 'instant',
  manualResizeSelector,
}: {
  scrollContainerElement: HTMLElement;
  scrollContentElement: HTMLElement;
  scrollBehavior?: ScrollBehavior;
  manualResizeSelector?: string;
}) => {
  const isAtBottom = () =>
    getScrollBottomInPx(scrollContainerElement) <= BOTTOM_THRESHOLD_IN_PX;

  let isPinnedToBottom = true;
  let lastScrollTop = scrollContainerElement.scrollTop;

  // Only scrolling up unpins: growth can land before our own scroll event fires
  const handleScroll = () => {
    const { scrollTop } = scrollContainerElement;

    if (isAtBottom()) {
      isPinnedToBottom = true;
    } else if (scrollTop < lastScrollTop) {
      isPinnedToBottom = false;
    }

    lastScrollTop = scrollTop;
  };

  let manualResizeElement: Element | null = null;
  let previousManualHeight: number | undefined;

  const disclosureObserver = manualResizeSelector
    ? new MutationObserver((mutations) => {
        for (const { target } of mutations) {
          const disclosure =
            target instanceof Element && target.closest(manualResizeSelector);

          if (disclosure) {
            manualResizeElement = disclosure;
            previousManualHeight = undefined;
            if (scrollBehavior === 'smooth') {
              scrollContainerElement.scrollTo({
                top: scrollContainerElement.scrollTop,
                behavior: 'instant',
              });
            }
            break;
          }
        }
      })
    : undefined;

  disclosureObserver?.observe(scrollContentElement, {
    attributes: true,
    attributeFilter: ['aria-expanded'],
    subtree: true,
  });

  // Media loads after its message renders, so heights change without a new message
  const resizeObserver = new ResizeObserver(() => {
    if (manualResizeElement?.isConnected) {
      const height = manualResizeElement.getBoundingClientRect().height;

      if (height !== previousManualHeight) {
        previousManualHeight = height;
        isPinnedToBottom = isAtBottom();
        return;
      }
    }

    manualResizeElement = null;
    if (isPinnedToBottom) {
      if (scrollBehavior === 'smooth') {
        scrollContainerElement.scrollTo({
          top: scrollContainerElement.scrollHeight,
          behavior: 'smooth',
        });
      } else {
        scrollContainerElement.scrollTop = scrollContainerElement.scrollHeight;
      }
    }
  });

  scrollContainerElement.addEventListener('scroll', handleScroll, {
    passive: true,
  });
  resizeObserver.observe(scrollContainerElement);
  resizeObserver.observe(scrollContentElement);

  return () => {
    scrollContainerElement.removeEventListener('scroll', handleScroll);
    resizeObserver.disconnect();
    disclosureObserver?.disconnect();
  };
};
