import { type LayoutCustomizationBarCorner } from '@/layout-customization/types/LayoutCustomizationBarCorner';

type GetLayoutCustomizationBarCornerRoundnessParams = {
  offset: { x: number; y: number };
  maxOffset: { x: number; y: number };
  ramp: number;
};

export const getLayoutCustomizationBarCornerRoundness = ({
  offset,
  maxOffset,
  ramp,
}: GetLayoutCustomizationBarCornerRoundnessParams): Record<
  LayoutCustomizationBarCorner,
  number
> => {
  const clampRoundness = (distance: number) =>
    Math.min(Math.max(distance / ramp, 0), 1);

  const distanceToTop = offset.y;
  const distanceToBottom = maxOffset.y - offset.y;
  const distanceToLeft = offset.x;
  const distanceToRight = maxOffset.x - offset.x;

  return {
    topLeft: clampRoundness(Math.min(distanceToTop, distanceToLeft)),
    topRight: clampRoundness(Math.min(distanceToTop, distanceToRight)),
    bottomRight: clampRoundness(Math.min(distanceToBottom, distanceToRight)),
    bottomLeft: clampRoundness(Math.min(distanceToBottom, distanceToLeft)),
  };
};
