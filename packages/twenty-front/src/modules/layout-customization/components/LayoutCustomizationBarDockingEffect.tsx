import { type MotionValue } from 'framer-motion';
import { useLayoutEffect } from 'react';

import { type LayoutCustomizationBarEdge } from '@/layout-customization/types/LayoutCustomizationBarEdge';
import { getLayoutCustomizationBarDockedOffset } from '@/layout-customization/utils/getLayoutCustomizationBarDockedOffset';
import { getLayoutCustomizationBarHomeOffset } from '@/layout-customization/utils/getLayoutCustomizationBarHomeOffset';

type LayoutCustomizationBarDockingEffectProps = {
  offsetX: MotionValue<number>;
  offsetY: MotionValue<number>;
  maxOffsetX: number;
  maxOffsetY: number;
  dockedEdges: LayoutCustomizationBarEdge[];
  isHome: boolean;
  onDock: () => void;
};

export const LayoutCustomizationBarDockingEffect = ({
  offsetX,
  offsetY,
  maxOffsetX,
  maxOffsetY,
  dockedEdges,
  isHome,
  onDock,
}: LayoutCustomizationBarDockingEffectProps) => {
  useLayoutEffect(() => {
    if (dockedEdges.length === 0) {
      return;
    }

    const maxOffset = { x: maxOffsetX, y: maxOffsetY };
    const docked = isHome
      ? getLayoutCustomizationBarHomeOffset({ maxOffset })
      : getLayoutCustomizationBarDockedOffset({
          offset: { x: offsetX.get(), y: offsetY.get() },
          maxOffset,
          edges: dockedEdges,
        });

    offsetX.set(docked.x);
    offsetY.set(docked.y);
    onDock();
  }, [maxOffsetX, maxOffsetY, dockedEdges, isHome, offsetX, offsetY, onDock]);

  return null;
};
