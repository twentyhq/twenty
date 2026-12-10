import { isDefined } from 'twenty-shared/utils';

import { getScrollBottomInPx } from '@/ui/utilities/scroll/utils/getScrollBottomInPx';

const BOTTOM_THRESHOLD_IN_PX = 8;

const isHeightTransitionRunning = (element: Element) =>
  element
    .getAnimations({ subtree: true })
    .some(
      (animation) =>
        animation instanceof CSSTransition &&
        animation.transitionProperty === 'height',
    );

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
  let manualResizeInitialHeight: number | undefined;
  let hasManualResizeTransitionRun = false;

  const disclosureObserver = manualResizeSelector
    ? new MutationObserver((mutations) => {
        for (const { target } of mutations) {
          const disclosure =
            target instanceof Element
              ? target.closest(manualResizeSelector)
              : null;

          if (isDefined(disclosure)) {
            manualResizeElement = disclosure;
            manualResizeInitialHeight =
              disclosure.getBoundingClientRect().height;
            hasManualResizeTransitionRun = false;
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
    if (manualResizeElement?.isConnected === true) {
      if (isHeightTransitionRunning(manualResizeElement)) {
        hasManualResizeTransitionRun = true;
        return;
      }

      const hasManualResizeEnded =
        hasManualResizeTransitionRun ||
        manualResizeElement.getBoundingClientRect().height !==
          manualResizeInitialHeight;

      if (hasManualResizeEnded) {
        manualResizeElement = null;
        return;
      }
    } else {
      manualResizeElement = null;
    }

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
