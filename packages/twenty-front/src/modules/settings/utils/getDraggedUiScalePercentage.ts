import { UI_SCALE_PERCENTAGE_RANGE } from 'twenty-shared/workspace';

import { type UiScaleDragTrack } from '@/settings/types/UiScaleDragTrack';

export const getDraggedUiScalePercentage = (
  { minX, maxX, grabOffsetX }: UiScaleDragTrack,
  pointerX: number,
) => {
  const { min, max } = UI_SCALE_PERCENTAGE_RANGE;
  const ratio = (pointerX - grabOffsetX - minX) / (maxX - minX);

  return Math.round(min + (max - min) * Math.min(1, Math.max(0, ratio)));
};
