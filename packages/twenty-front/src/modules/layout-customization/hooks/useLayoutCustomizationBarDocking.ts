import { animate, useMotionValue, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';

import { LAYOUT_CUSTOMIZATION_BAR_CORNER_SNAP_DISTANCE } from '@/layout-customization/constants/LayoutCustomizationBarCornerSnapDistance';
import { type LayoutCustomizationBarEdge } from '@/layout-customization/types/LayoutCustomizationBarEdge';
import { getLayoutCustomizationBarDockedOffset } from '@/layout-customization/utils/getLayoutCustomizationBarDockedOffset';
import { getLayoutCustomizationBarSnappedOffset } from '@/layout-customization/utils/getLayoutCustomizationBarSnappedOffset';

const HOME_EDGES: LayoutCustomizationBarEdge[] = ['top', 'left'];

type Size = { width: number; height: number };

type UseLayoutCustomizationBarDockingArgs = {
  barSize: Size;
  viewportSize: Size;
  gutter: number;
};

export const useLayoutCustomizationBarDocking = ({
  barSize,
  viewportSize,
  gutter,
}: UseLayoutCustomizationBarDockingArgs) => {
  const prefersReducedMotion = useReducedMotion();
  const offsetX = useMotionValue(0);
  const offsetY = useMotionValue(0);
  const [dockedEdges, setDockedEdges] =
    useState<LayoutCustomizationBarEdge[]>(HOME_EDGES);
  const [isMoving, setIsMoving] = useState(false);

  useEffect(() => {
    if (isMoving || dockedEdges.length === 0) {
      return;
    }

    const docked = getLayoutCustomizationBarDockedOffset({
      offset: { x: offsetX.get(), y: offsetY.get() },
      maxOffset: {
        x: viewportSize.width - gutter * 2 - barSize.width,
        y: viewportSize.height - gutter * 2 - barSize.height,
      },
      edges: dockedEdges,
    });

    offsetX.set(docked.x);
    offsetY.set(docked.y);
  }, [barSize, viewportSize, gutter, dockedEdges, isMoving, offsetX, offsetY]);

  const startMoving = () => {
    setIsMoving(true);
    setDockedEdges([]);
  };

  const moveTo = (
    offset: { x: number; y: number },
    edges: LayoutCustomizationBarEdge[],
  ) => {
    startMoving();

    const transition = prefersReducedMotion
      ? { duration: 0 }
      : { type: 'spring' as const, stiffness: 380, damping: 30 };

    Promise.all([
      animate(offsetX, offset.x, transition),
      animate(offsetY, offset.y, transition),
    ]).then(() => {
      setDockedEdges(edges);
      setIsMoving(false);
    });
  };

  const dockToClosestEdge = () => {
    const { x, y, edges } = getLayoutCustomizationBarSnappedOffset({
      offset: { x: offsetX.get(), y: offsetY.get() },
      barSize,
      viewportSize,
      gutter,
      cornerSnapDistance: LAYOUT_CUSTOMIZATION_BAR_CORNER_SNAP_DISTANCE,
    });

    moveTo({ x, y }, edges);
  };

  const returnHome = () => moveTo({ x: 0, y: 0 }, HOME_EDGES);

  return {
    offsetX,
    offsetY,
    dockedEdges,
    isMoving,
    startMoving,
    dockToClosestEdge,
    returnHome,
  };
};
