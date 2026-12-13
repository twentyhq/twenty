import { useReducedMotion } from 'framer-motion';
import { type RefObject, useEffect, useLayoutEffect } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';
import { ANIMATION } from 'twenty-ui/theme';

type AiChatApprovalStackEffectProps = {
  activeCardId: string | undefined;
  isPaged: boolean;
  scrollerRef: RefObject<HTMLDivElement | null>;
};

export const AiChatApprovalStackEffect = ({
  activeCardId,
  isPaged,
  scrollerRef,
}: AiChatApprovalStackEffectProps) => {
  const shouldReduceMotion = useReducedMotion();

  useLayoutEffect(() => {
    const scroller = scrollerRef.current;

    if (!isDefined(scroller)) {
      return;
    }

    const content = scroller.querySelector<HTMLElement>(
      doNotTranslate(':scope > :not([hidden]) [data-approval-card-content]'),
    );

    scroller.scrollTop = 0;
    if (isDefined(content)) {
      content.scrollTop = 0;
    }

    if (!isPaged || shouldReduceMotion) {
      return;
    }

    const previousHeight = parseFloat(
      scroller.style.getPropertyValue('--approval-stack-height'),
    );

    if (!Number.isFinite(previousHeight)) {
      return;
    }

    const options = {
      duration: ANIMATION.duration.fast * 1000,
      easing: 'ease-out',
    };
    const surface = scroller.parentElement ?? scroller;
    const enter = surface.animate(
      [
        { transform: 'scaleX(0.97)', opacity: 0.45 },
        { transform: 'none', opacity: 1 },
      ],
      options,
    );
    const heightDelta = previousHeight - scroller.offsetHeight;

    // Resizing the outer frame would clip the header as taller cards enter.
    if (!isDefined(content) || Math.abs(heightDelta) < 1) {
      return () => enter.cancel();
    }

    const height = content.offsetHeight;
    const resize = content.animate(
      [
        { height: `${Math.max(0, height + heightDelta)}px`, overflow: 'clip' },
        { height: `${height}px`, overflow: 'clip' },
      ],
      options,
    );

    return () => {
      enter.cancel();
      resize.cancel();
    };
  }, [activeCardId, isPaged, scrollerRef, shouldReduceMotion]);

  useEffect(() => {
    const scroller = scrollerRef.current;

    if (!isPaged || !isDefined(scroller) || shouldReduceMotion) {
      return;
    }

    // Keep the last painted height, including when another click interrupts a resize.
    const observer = new ResizeObserver(([entry]) => {
      scroller.style.setProperty(
        '--approval-stack-height',
        `${entry.contentRect.height}px`,
      );
    });

    observer.observe(scroller);

    return () => {
      observer.disconnect();
      scroller.style.removeProperty('--approval-stack-height');
    };
  }, [isPaged, scrollerRef, shouldReduceMotion]);

  return null;
};
