import { type LayoutCustomizationBarCorner } from '@/layout-customization/types/LayoutCustomizationBarCorner';

type GetLayoutCustomizationBarCornerRoundnessParams = {
  offset: { x: number; y: number };
  maxOffset: { x: number; y: number };
  ramp: number;
};

const clampRoundness = (distance: number, ramp: number) =>
  Math.min(Math.max(distance / ramp, 0), 1);

export const getLayoutCustomizationBarCornerRoundness = ({
  offset,
  maxOffset,
  ramp,
}: GetLayoutCustomizationBarCornerRoundnessParams): Record<
  LayoutCustomizationBarCorner,
  number
> => {
  const distanceToTop = offset.y;
  const distanceToBottom = maxOffset.y - offset.y;
  const distanceToLeft = offset.x;
  const distanceToRight = maxOffset.x - offset.x;

  return {
    topLeft: clampRoundness(Math.min(distanceToTop, distanceToLeft), ramp),
    topRight: clampRoundness(Math.min(distanceToTop, distanceToRight), ramp),
    bottomRight: clampRoundness(
      Math.min(distanceToBottom, distanceToRight),
      ramp,
    ),
    bottomLeft: clampRoundness(
      Math.min(distanceToBottom, distanceToLeft),
      ramp,
    ),
  };
};
