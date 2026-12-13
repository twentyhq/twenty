import { useReducedMotion } from 'framer-motion';
import { type RefObject, useLayoutEffect } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';
import { ANIMATION } from 'twenty-ui/theme';

type AiChatApprovalStackEffectProps = {
  activeCardId: string | undefined;
  isPaged: boolean;
  scrollerRef: RefObject<HTMLDivElement | null>;
  leavingRef: RefObject<HTMLDivElement | null>;
  onLeaveComplete: () => void;
};

export const AiChatApprovalStackEffect = ({
  activeCardId,
  isPaged,
  scrollerRef,
  leavingRef,
  onLeaveComplete,
}: AiChatApprovalStackEffectProps) => {
  const shouldReduceMotion = useReducedMotion();

  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    const leaving = leavingRef.current;

    if (!isDefined(scroller)) {
      return;
    }

    const content = scroller.querySelector<HTMLElement>(
      doNotTranslate('[data-approval-card-content]'),
    );

    scroller.scrollTop = 0;
    if (isDefined(content)) {
      content.scrollTop = 0;
    }

    const surface = scroller.parentElement;
    const stack = surface?.parentElement;
    if (
      !isDefined(stack) ||
      !isDefined(surface) ||
      !isPaged ||
      shouldReduceMotion ||
      scroller.offsetWidth === 0
    ) {
      if (isDefined(leaving)) {
        onLeaveComplete();
      }
      return;
    }

    const previousHeight = parseFloat(
      stack.style.getPropertyValue('--approval-stack-height'),
    );
    const observer = new ResizeObserver(([entry]) => {
      stack.style.setProperty(
        '--approval-stack-height',
        `${entry.contentRect.height}px`,
      );
    });
    observer.observe(scroller);

    if (!Number.isFinite(previousHeight) && !isDefined(leaving)) {
      return () => observer.disconnect();
    }

    const options = {
      duration: (ANIMATION.duration.normal + ANIMATION.duration.instant) * 1000,
      easing: 'ease-in-out',
    };

    const exit = leaving?.animate(
      [
        { transform: 'none', opacity: 1 },
        {
          transform: 'translate(-4%, -28px) scale(0.9)',
          opacity: 1,
          offset: 0.5,
        },
        { transform: 'translateY(-36px) scale(0.82)', opacity: 0 },
      ],
      { ...options, fill: 'forwards' },
    );
    if (isDefined(exit)) {
      exit.onfinish = onLeaveComplete;
    }

    const enter = surface.animate(
      isDefined(exit)
        ? [
            {
              transform: 'translateY(-16px) scale(0.88)',
              opacity: 0,
              pointerEvents: 'none',
            },
            {
              transform: 'translateX(5%) scale(0.9)',
              opacity: 0,
              offset: 0.22,
              pointerEvents: 'none',
            },
            {
              transform: 'translateX(3%) scale(0.94)',
              opacity: 1,
              offset: 0.43,
              pointerEvents: 'none',
            },
            { transform: 'none', opacity: 1, pointerEvents: 'none' },
          ]
        : [{ opacity: 0.5 }, { opacity: 1 }],
      options,
    );
    const fade = isDefined(exit)
      ? scroller.animate(
          [
            { opacity: 0 },
            { opacity: 0, offset: 0.4 },
            { opacity: 1, offset: 0.8 },
            { opacity: 1 },
          ],
          options,
        )
      : undefined;

    const heightDelta =
      (leaving?.offsetHeight || previousHeight) - scroller.offsetHeight;
    // Resize only the body so the header and actions stay in view.
    const height = content?.offsetHeight ?? 0;
    const resize =
      isDefined(content) && Math.abs(heightDelta) >= 1
        ? content.animate(
            [
              {
                height: `${Math.max(0, height + heightDelta)}px`,
                overflow: 'clip',
              },
              { height: `${height}px`, overflow: 'clip' },
            ],
            {
              ...options,
              easing: isDefined(exit)
                ? 'cubic-bezier(0.64, 0, 0.3, 1)'
                : 'ease-out',
            },
          )
        : undefined;

    return () => {
      observer.disconnect();
      enter.cancel();
      if (isDefined(exit)) {
        exit.onfinish = null;
        exit.cancel();
      }
      fade?.cancel();
      resize?.cancel();
    };
  }, [
    activeCardId,
    isPaged,
    scrollerRef,
    leavingRef,
    onLeaveComplete,
    shouldReduceMotion,
  ]);

  return null;
};
