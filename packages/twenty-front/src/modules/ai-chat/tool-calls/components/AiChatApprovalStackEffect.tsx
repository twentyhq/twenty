import { useReducedMotion } from 'framer-motion';
import { type RefObject, useLayoutEffect } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';
import { ApprovalCard } from 'twenty-ui/components/feedback';
import { ANIMATION } from 'twenty-ui/theme';

type AiChatApprovalStackEffectProps = {
  activeCardId: string | undefined;
  isPaged: boolean;
  dragHeight: number | undefined;
  fadingIndex: number | undefined;
  onFadeComplete: () => void;
  scrollerRef: RefObject<HTMLDivElement | null>;
  leavingRef: RefObject<HTMLDivElement | null>;
  onLeaveComplete: () => void;
};

export const AiChatApprovalStackEffect = ({
  activeCardId,
  isPaged,
  dragHeight,
  fadingIndex,
  onFadeComplete,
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

    const surface = scroller.parentElement;
    const stack = surface?.parentElement;
    if (isDefined(dragHeight) && isDefined(leaving)) {
      onLeaveComplete();
    }

    if (isDefined(dragHeight)) {
      stack?.style.setProperty('--approval-drag-height', `${dragHeight}px`);
      return;
    }

    const heldHeight = parseFloat(
      stack?.style.getPropertyValue('--approval-drag-height') ?? '',
    );
    stack?.style.removeProperty('--approval-drag-height');
    const wasDragging = Number.isFinite(heldHeight);
    const content = ApprovalCard.getVisibleContent(scroller);

    const shouldAnimate =
      isDefined(stack) &&
      isDefined(surface) &&
      isPaged &&
      !shouldReduceMotion &&
      scroller.offsetWidth > 0;

    if (!shouldAnimate && isDefined(leaving)) {
      onLeaveComplete();
    }
    if (!shouldAnimate) {
      return;
    }

    const previousHeight = wasDragging
      ? heldHeight
      : parseFloat(stack.style.getPropertyValue('--approval-stack-height'));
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
      duration: ANIMATION.duration.normal * 1000,
      easing: 'ease-in-out',
    };
    const exit = leaving?.animate([{ opacity: 1 }, { opacity: 0 }], options);
    if (isDefined(exit)) {
      exit.onfinish = onLeaveComplete;
    }

    const enter = wasDragging
      ? undefined
      : surface.animate(
          isDefined(exit)
            ? [{ pointerEvents: 'none' }, { pointerEvents: 'none' }]
            : [{ opacity: 0.5 }, { opacity: 1 }],
          options,
        );
    const heightDelta =
      (leaving?.offsetHeight || previousHeight) - scroller.offsetHeight;

    const alignFooters = ({
      body,
      isLeaving,
    }: {
      body: HTMLElement | null;
      isLeaving: boolean;
    }) => {
      if (!isDefined(body) || Math.abs(heightDelta) < 1) {
        return;
      }

      const start = body.offsetHeight + (isLeaving ? 0 : heightDelta);
      return body.animate(
        [
          { height: `${Math.max(0, start)}px`, overflow: 'clip' },
          { height: `${Math.max(0, start - heightDelta)}px`, overflow: 'clip' },
        ],
        options,
      );
    };

    const resize = alignFooters({ body: content, isLeaving: false });
    const resizeLeaving = isDefined(leaving)
      ? alignFooters({
          body: ApprovalCard.getVisibleContent(leaving),
          isLeaving: true,
        })
      : undefined;

    return () => {
      observer.disconnect();
      enter?.cancel();
      if (isDefined(exit)) {
        exit.onfinish = null;
        exit.cancel();
      }
      resize?.cancel();
      resizeLeaving?.cancel();
    };
  }, [
    activeCardId,
    dragHeight,
    isPaged,
    scrollerRef,
    leavingRef,
    onLeaveComplete,
    shouldReduceMotion,
  ]);

  useLayoutEffect(() => {
    const stack = scrollerRef.current?.parentElement?.parentElement;
    if (!isDefined(stack) || !isDefined(dragHeight)) {
      return;
    }

    const surfaces = Array.from(
      stack.querySelectorAll<HTMLElement>(doNotTranslate('[data-turn]')),
    );
    const bodies = surfaces.map((surface) => {
      const body = ApprovalCard.getVisibleContent(surface);
      const fixedHeight =
        (surface.firstElementChild?.clientHeight ?? 0) -
        (body?.offsetHeight ?? 0);

      return { body, height: Math.max(0, dragHeight - fixedHeight) };
    });

    for (const { body, height } of bodies) {
      if (isDefined(body)) {
        body.style.height = `${height}px`;
        body.style.overflowY = 'hidden';
      }
    }

    const outgoing = surfaces.find(
      (surface) => surface.dataset.turn === 'from',
    );
    const fade = outgoing?.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: ANIMATION.duration.fast * 1000,
      easing: 'ease-out',
    });
    if (isDefined(fade)) {
      fade.onfinish = onFadeComplete;
    }

    return () => {
      if (isDefined(fade)) {
        fade.onfinish = null;
        fade.cancel();
      }
      for (const { body } of bodies) {
        body?.style.removeProperty('height');
        body?.style.removeProperty('overflow-y');
      }
    };
  }, [activeCardId, dragHeight, fadingIndex, onFadeComplete, scrollerRef]);

  return null;
};
