import { type UiScaleDragTrack } from '@/settings/types/UiScaleDragTrack';

export const getUiScaleDragTrack = ({
  sliderControl,
  thumb,
  pointerX,
  isThumbPressed,
}: {
  sliderControl: HTMLElement;
  thumb: HTMLElement;
  pointerX: number;
  isThumbPressed: boolean;
}): UiScaleDragTrack => {
  const controlRect = sliderControl.getBoundingClientRect();
  const thumbRect = thumb.getBoundingClientRect();
  const thumbRadius = thumbRect.width / 2;
  const startX = controlRect.left + thumbRadius;
  const endX = controlRect.right - thumbRadius;
  const isRightToLeft = getComputedStyle(sliderControl).direction === 'rtl';

  return {
    minX: isRightToLeft ? endX : startX,
    maxX: isRightToLeft ? startX : endX,
    grabOffsetX: isThumbPressed ? pointerX - thumbRect.left - thumbRadius : 0,
  };
};
