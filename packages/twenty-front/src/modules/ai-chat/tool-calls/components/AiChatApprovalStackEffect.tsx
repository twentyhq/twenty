import { type RefObject, useEffect, useLayoutEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

type AiChatApprovalStackEffectProps = {
  activeCardId: string | undefined;
  isPaged: boolean;
  surfaceRef: RefObject<HTMLDivElement | null>;
  scrollerRef: RefObject<HTMLDivElement | null>;
};

export const AiChatApprovalStackEffect = ({
  activeCardId,
  isPaged,
  surfaceRef,
  scrollerRef,
}: AiChatApprovalStackEffectProps) => {
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;

    if (isDefined(scroller)) {
      scroller.scrollTop = 0;
    }
  }, [activeCardId, scrollerRef]);

  // The card mounts after this sibling's layout effects, so observe it after commit.
  useEffect(() => {
    const surface = surfaceRef.current;
    const scroller = scrollerRef.current;

    if (!isPaged || !isDefined(surface) || !isDefined(scroller)) {
      return;
    }

    // Observing the animated surface itself would feed each frame back into the transition.
    const observer = new ResizeObserver(([entry]) => {
      surface.style.setProperty(
        '--approval-stack-height',
        `${entry.contentRect.height}px`,
      );
    });

    observer.observe(scroller);

    return () => {
      observer.disconnect();
      surface.style.removeProperty('--approval-stack-height');
    };
  }, [isPaged, surfaceRef, scrollerRef]);

  return null;
};
