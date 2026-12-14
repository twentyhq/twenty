import { useReducedMotion } from 'framer-motion';
import {
  type MouseEvent,
  type PointerEvent,
  type RefObject,
  useCallback,
  useState,
} from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

import { getUiZoom } from '@/ui/theme/utils/getUiZoom';

const DRAG_THRESHOLD = 5;
const DISTANCE_PER_CARD = 112;

type ApprovalDrag = {
  height: number;
  grabbedIndex: number;
  pointerId: number;
  startY: number;
  zoom: number;
  order: number[];
};

type ApprovalFade = {
  height: number;
  from: number;
  to: number;
};

export const useAiChatApprovalDrag = ({
  activeIndex,
  scrollerRef,
  pendingIndexes,
  onSelect,
}: {
  activeIndex: number;
  scrollerRef: RefObject<HTMLDivElement | null>;
  pendingIndexes: number[];
  onSelect: (index: number) => void;
}) => {
  const [drag, setDrag] = useState<ApprovalDrag | null>(null);
  const [didDrag, setDidDrag] = useState(false);
  const [fade, setFade] = useState<ApprovalFade>();
  const shouldReduceMotion = useReducedMotion();
  const onFadeComplete = useCallback(() => setFade(undefined), []);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (
      isDefined(drag) ||
      !isDefined(scrollerRef.current) ||
      pendingIndexes.length === 0 ||
      !event.isPrimary ||
      event.button !== 0 ||
      !(event.target instanceof Element)
    ) {
      return;
    }

    setDidDrag(false);
    const edge = event.target.closest<HTMLElement>(
      doNotTranslate('[data-stack-index]'),
    );
    const header = event.target.closest<HTMLElement>(
      doNotTranslate('[data-approval-card-header]'),
    );
    const handle = edge ?? header;

    if (
      !isDefined(handle) ||
      (isDefined(header) &&
        event.target.closest(
          doNotTranslate(
            'button, a, input, [role="button"], [contenteditable]',
          ),
        ))
    ) {
      return;
    }

    event.preventDefault();
    (edge ?? event.currentTarget).setPointerCapture?.(event.pointerId);
    setFade(undefined);
    setDrag({
      height: scrollerRef.current.offsetHeight,
      grabbedIndex: isDefined(edge)
        ? Number(edge.dataset.stackIndex)
        : activeIndex,
      pointerId: event.pointerId,
      startY: event.clientY,
      zoom: getUiZoom(),
      order: [activeIndex, ...pendingIndexes],
    });
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (
      !isDefined(drag) ||
      event.pointerId !== drag.pointerId ||
      pendingIndexes.length === 0
    ) {
      return;
    }

    const delta = (event.clientY - drag.startY) / drag.zoom;
    if (!didDrag) {
      if (Math.abs(delta) < DRAG_THRESHOLD) {
        return;
      }

      // The original handle can disappear when its card changes depth.
      event.currentTarget.setPointerCapture?.(event.pointerId);
      setDidDrag(true);
    }

    const step = Math.round(delta / DISTANCE_PER_CARD);
    const count = drag.order.length;
    const selected = drag.order[((step % count) + count) % count];

    if (selected === activeIndex || !pendingIndexes.includes(selected)) {
      return;
    }

    if (!shouldReduceMotion && drag.height > 0) {
      setFade({ from: activeIndex, to: selected, height: drag.height });
    }

    onSelect(selected);
  };

  const finishDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (
      drag?.pointerId !== event.pointerId ||
      (didDrag &&
        event.type === 'lostpointercapture' &&
        event.target !== event.currentTarget)
    ) {
      return;
    }

    setDrag(null);
  };

  const onClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    if (didDrag && event.detail > 0) {
      event.preventDefault();
      event.stopPropagation();
      setDidDrag(false);
    }
  };

  const currentFade = fade?.to === activeIndex ? fade : undefined;

  return {
    dragHeight: (didDrag ? drag?.height : undefined) ?? currentFade?.height,
    fadingIndex: currentFade?.from,
    onFadeComplete,
    grabbedIndex: drag?.grabbedIndex,
    isDragging: isDefined(drag) && didDrag,
    onPointerDown,
    onPointerMove,
    finishDrag,
    onClickCapture,
  };
};
