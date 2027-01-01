import { type PointerEvent, type RefObject, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { type UiScaleDragTrack } from '@/settings/types/UiScaleDragTrack';
import { getDraggedUiScalePercentage } from '@/settings/utils/getDraggedUiScalePercentage';
import { getUiScaleDragTrack } from '@/settings/utils/getUiScaleDragTrack';

type UseUiScaleMouseDragArgs = {
  percentage: number;
  thumbRef: RefObject<HTMLElement | null>;
  onDragStart: () => void;
  onPercentageChange: (percentage: number) => void;
  onDragEnd: () => void;
};

export const useUiScaleMouseDrag = ({
  percentage: displayedPercentage,
  thumbRef,
  onDragStart,
  onPercentageChange,
  onDragEnd,
}: UseUiScaleMouseDragArgs) => {
  const [dragTrack, setDragTrack] = useState<UiScaleDragTrack | null>(null);
  const [hasMouseMoved, setHasMouseMoved] = useState(false);

  const startMouseDrag = (event: PointerEvent<HTMLDivElement>) => {
    const thumb = thumbRef.current;

    if (!isDefined(thumb)) {
      return;
    }

    const isThumbPressed =
      event.target instanceof Node && thumb.contains(event.target);

    const pressedTrack = getUiScaleDragTrack({
      sliderControl: event.currentTarget,
      thumb,
      pointerX: event.clientX,
      isThumbPressed,
    });

    event.currentTarget.setPointerCapture(event.pointerId);
    onDragStart();
    setDragTrack(pressedTrack);

    if (!isThumbPressed) {
      onPercentageChange(
        getDraggedUiScalePercentage(pressedTrack, event.clientX),
      );
    }
  };

  const moveMouseDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!isDefined(dragTrack)) {
      return;
    }

    const percentage = getDraggedUiScalePercentage(dragTrack, event.clientX);

    if (percentage === displayedPercentage) {
      return;
    }

    setHasMouseMoved(true);
    onPercentageChange(percentage);
    event.currentTarget.scrollIntoView({ block: 'nearest' });
  };

  const endMouseDrag = () => {
    setDragTrack(null);
    setHasMouseMoved(false);

    if (isDefined(dragTrack)) {
      onDragEnd();
    }
  };

  return {
    isMouseHeld: isDefined(dragTrack),
    hasMouseMoved,
    startMouseDrag,
    moveMouseDrag,
    endMouseDrag,
  };
};
