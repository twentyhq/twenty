import { type RefObject, useEffect, useRef } from 'react';
import { isDefined } from 'twenty-shared/utils';

const NEAR_BOTTOM_MARGIN_PX = 80;

export const useFollowLatestContent = <TElement extends HTMLElement>({
  turnKey,
  contentKey,
}: {
  turnKey: unknown;
  contentKey: unknown;
}): RefObject<TElement | null> => {
  const endRef = useRef<TElement>(null);
  const isNearBottomRef = useRef(true);

  useEffect(() => {
    const end = endRef.current;

    if (!isDefined(end)) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        isNearBottomRef.current = entry.isIntersecting;
      },
      // The list scrolls inside the pane, so the margin applies to it rather than to the viewport
      {
        root: end.parentElement,
        rootMargin: `0px 0px ${NEAR_BOTTOM_MARGIN_PX}px 0px`,
      },
    );

    observer.observe(end);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [turnKey]);

  useEffect(() => {
    if (isNearBottomRef.current) {
      endRef.current?.scrollIntoView({ block: 'end' });
    }
  }, [contentKey]);

  return endRef;
};
