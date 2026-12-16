import {
  type MotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';

import { LAYOUT_CUSTOMIZATION_BAR_CORNER_ROUNDNESS_RAMP } from '@/layout-customization/constants/LayoutCustomizationBarCornerRoundnessRamp';
import { type LayoutCustomizationBarCorner } from '@/layout-customization/types/LayoutCustomizationBarCorner';
import { getLayoutCustomizationBarCornerRoundness } from '@/layout-customization/utils/getLayoutCustomizationBarCornerRoundness';

type UseLayoutCustomizationBarCornerRoundnessParams = {
  offsetX: MotionValue<number>;
  offsetY: MotionValue<number>;
  maxOffset: { x: number; y: number };
  corner: LayoutCustomizationBarCorner;
  isMoving: boolean;
};

export const useLayoutCustomizationBarCornerRoundness = ({
  offsetX,
  offsetY,
  maxOffset,
  corner,
  isMoving,
}: UseLayoutCustomizationBarCornerRoundnessParams) => {
  const prefersReducedMotion = useReducedMotion();

  const roundness = useTransform(
    [offsetX, offsetY],
    ([x, y]: number[]) =>
      getLayoutCustomizationBarCornerRoundness({
        offset: { x, y },
        maxOffset,
        ramp: LAYOUT_CUSTOMIZATION_BAR_CORNER_ROUNDNESS_RAMP,
      })[corner],
  );

  return useSpring(
    roundness,
    prefersReducedMotion || !isMoving
      ? { duration: 0 }
      : { stiffness: 900, damping: 60 },
  );
};
