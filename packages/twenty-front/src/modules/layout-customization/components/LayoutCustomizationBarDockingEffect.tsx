import { type MotionValue } from 'framer-motion';
import { useLayoutEffect } from 'react';

import { type LayoutCustomizationBarEdge } from '@/layout-customization/types/LayoutCustomizationBarEdge';
import { getLayoutCustomizationBarDockedOffset } from '@/layout-customization/utils/getLayoutCustomizationBarDockedOffset';
import { getLayoutCustomizationBarHomeOffset } from '@/layout-customization/utils/getLayoutCustomizationBarHomeOffset';

type LayoutCustomizationBarDockingEffectProps = {
  offsetX: MotionValue<number>;
  offsetY: MotionValue<number>;
  maxOffset: { x: number; y: number };
  dockedEdges: LayoutCustomizationBarEdge[];
  isHome: boolean;
  onDock: () => void;
};

export const LayoutCustomizationBarDockingEffect = ({
  offsetX,
  offsetY,
  maxOffset,
  dockedEdges,
  isHome,
  onDock,
}: LayoutCustomizationBarDockingEffectProps) => {
  useLayoutEffect(() => {
    if (dockedEdges.length === 0) {
      return;
    }

    const maxOffsetValue = { x: maxOffset.x, y: maxOffset.y };
    const docked = isHome
      ? getLayoutCustomizationBarHomeOffset({ maxOffset: maxOffsetValue })
      : getLayoutCustomizationBarDockedOffset({
          offset: { x: offsetX.get(), y: offsetY.get() },
          maxOffset: maxOffsetValue,
          edges: dockedEdges,
        });

    offsetX.set(docked.x);
    offsetY.set(docked.y);
    onDock();
  }, [maxOffset.x, maxOffset.y, dockedEdges, isHome, offsetX, offsetY, onDock]);

  return null;
};
