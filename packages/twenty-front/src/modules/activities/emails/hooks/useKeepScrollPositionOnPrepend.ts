import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { getScrollBottomInPx } from '@/ui/utilities/scroll/utils/getScrollBottomInPx';

export const useKeepScrollPositionOnPrepend = ({
  scrollContainerRef,
  firstItemId,
}: {
  scrollContainerRef: RefObject<HTMLElement | null>;
  firstItemId: string | undefined;
}) => {
  // Tracks a scroll offset, which must not re-render the thread on every scroll
  // oxlint-disable-next-line twenty/no-state-useref
  const scrollBottomInPxRef = useRef(0);

  useEffect(() => {
    const scrollContainerElement = scrollContainerRef.current;

    if (!isDefined(scrollContainerElement)) {
      return;
    }

    const handleScroll = () => {
      scrollBottomInPxRef.current = getScrollBottomInPx(scrollContainerElement);
    };

    scrollContainerElement.addEventListener('scroll', handleScroll, {
      passive: true,
    });

    return () => {
      scrollContainerElement.removeEventListener('scroll', handleScroll);
    };
  }, [scrollContainerRef]);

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
