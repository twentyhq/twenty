import { type MouseEvent, type PointerEvent, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { getUiZoom } from '@/ui/theme/utils/getUiZoom';

const DRAG_THRESHOLD = 5;
const DISTANCE_PER_CARD = 112;

type ApprovalDrag = {
  grabbedIndex: number;
  pointerId: number;
  startY: number;
  zoom: number;
  order: number[];
};

export const useAiChatApprovalDrag = ({
  activeIndex,
  pendingIndexes,
  onSelect,
}: {
  activeIndex: number;
  pendingIndexes: number[];
  onSelect: (index: number) => void;
}) => {
  const [drag, setDrag] = useState<ApprovalDrag | null>(null);
  const [didDrag, setDidDrag] = useState(false);

  const handleDragStart = (
    event: PointerEvent<HTMLElement>,
    grabbedIndex: number,
  ) => {
    if (
      isDefined(drag) ||
      pendingIndexes.length === 0 ||
      !event.isPrimary ||
      event.button !== 0
    ) {
      return;
    }

    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setDidDrag(false);
    setDrag({
      grabbedIndex,
      pointerId: event.pointerId,
      startY: event.clientY,
      zoom: getUiZoom(),
      order: [activeIndex, ...pendingIndexes],
    });
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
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

    onSelect(selected);
  };

  const handleDragEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (
      drag?.pointerId !== event.pointerId ||
      (didDrag &&
        event.type === 'lostpointercapture' &&
        event.target !== event.currentTarget)
    ) {
      return;
    }

    setDrag(null);

    // No click follows a cancelled drag, so nothing would reset the suppression.
    if (event.type === 'pointercancel') {
      setDidDrag(false);
    }
  };

  const handleClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    if (didDrag && event.detail > 0) {
      event.preventDefault();
      event.stopPropagation();
      setDidDrag(false);
    }
  };

  return {
    grabbedIndex: drag?.grabbedIndex,
    isDragging: isDefined(drag) && didDrag,
    handleDragStart,
    handlePointerMove,
    handleDragEnd,
    handleClickCapture,
  };
};
