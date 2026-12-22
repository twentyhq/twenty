import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { getScrollBottomInPx } from '@/ui/utilities/scroll/utils/getScrollBottomInPx';

export const useKeepScrollPositionOnPrepend = ({
  scrollContainerRef,
  scrollContentRef,
  firstItemId,
}: {
  scrollContainerRef: RefObject<HTMLElement | null>;
  scrollContentRef: RefObject<HTMLElement | null>;
  firstItemId: string | undefined;
}) => {
  // Tracks a scroll offset, which must not re-render the thread on every scroll
  // oxlint-disable-next-line twenty/no-state-useref
  const scrollBottomInPxRef = useRef(0);

  useEffect(() => {
    const scrollContainerElement = scrollContainerRef.current;
    const scrollContentElement = scrollContentRef.current;

    if (
      !isDefined(scrollContainerElement) ||
      !isDefined(scrollContentElement)
    ) {
      return;
    }

    const storeScrollBottom = () => {
      scrollBottomInPxRef.current = getScrollBottomInPx(scrollContainerElement);
    };

    // Media loading or the composer growing moves the bottom without a scroll
    const resizeObserver = new ResizeObserver(storeScrollBottom);

    scrollContainerElement.addEventListener('scroll', storeScrollBottom, {
      passive: true,
    });
    resizeObserver.observe(scrollContainerElement);
    resizeObserver.observe(scrollContentElement);

    return () => {
      scrollContainerElement.removeEventListener('scroll', storeScrollBottom);
      resizeObserver.disconnect();
    };
  }, [scrollContainerRef, scrollContentRef]);

  // Items added above the viewport keep its distance to the bottom unchanged
  useLayoutEffect(() => {
    const scrollContainerElement = scrollContainerRef.current;

    if (!isDefined(scrollContainerElement)) {
      return;
    }

    scrollContainerElement.scrollTop =
      scrollContainerElement.scrollHeight -
      scrollContainerElement.clientHeight -
      scrollBottomInPxRef.current;
  }, [firstItemId, scrollContainerRef]);
};
