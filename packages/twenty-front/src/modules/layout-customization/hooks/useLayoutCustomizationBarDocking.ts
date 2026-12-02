import { animate, useMotionValue, useReducedMotion } from 'framer-motion';
import { useState } from 'react';

import { LAYOUT_CUSTOMIZATION_BAR_CORNER_SNAP_DISTANCE } from '@/layout-customization/constants/LayoutCustomizationBarCornerSnapDistance';
import { type LayoutCustomizationBarDimensions } from '@/layout-customization/types/LayoutCustomizationBarDimensions';
import { type LayoutCustomizationBarEdge } from '@/layout-customization/types/LayoutCustomizationBarEdge';
import { getLayoutCustomizationBarDockedOffset } from '@/layout-customization/utils/getLayoutCustomizationBarDockedOffset';
import { getLayoutCustomizationBarHomeOffset } from '@/layout-customization/utils/getLayoutCustomizationBarHomeOffset';
import { getLayoutCustomizationBarMaxOffset } from '@/layout-customization/utils/getLayoutCustomizationBarMaxOffset';
import { getLayoutCustomizationBarSnappedOffset } from '@/layout-customization/utils/getLayoutCustomizationBarSnappedOffset';
import { isLayoutCustomizationBarVerticalAxisEdge } from '@/layout-customization/utils/isLayoutCustomizationBarVerticalAxisEdge';

const HOME_EDGES: LayoutCustomizationBarEdge[] = ['top'];
const NO_EDGES: LayoutCustomizationBarEdge[] = [];

type UseLayoutCustomizationBarDockingParams = {
  barSize: LayoutCustomizationBarDimensions;
  viewportSize: LayoutCustomizationBarDimensions;
  gutter: number;
};

type MoveToParams = {
  offset: { x: number; y: number };
  edges: LayoutCustomizationBarEdge[];
  isHomeTarget?: boolean;
};

export const useLayoutCustomizationBarDocking = ({
  barSize,
  viewportSize,
  gutter,
}: UseLayoutCustomizationBarDockingParams) => {
  const prefersReducedMotion = useReducedMotion();
  const offsetX = useMotionValue(0);
  const offsetY = useMotionValue(0);
  const [targetEdges, setTargetEdges] =
    useState<LayoutCustomizationBarEdge[]>(HOME_EDGES);
  const [isHome, setIsHome] = useState(true);
  const [isMoving, setIsMoving] = useState(false);

  const maxOffset = getLayoutCustomizationBarMaxOffset({
    barSize,
    viewportSize,
    gutter,
  });

  const startMoving = () => {
    setTargetEdges([]);
    setIsHome(false);
    setIsMoving(true);
  };

  const moveTo = ({ offset, edges, isHomeTarget = false }: MoveToParams) => {
    startMoving();
    setTargetEdges(edges);
    setIsHome(isHomeTarget);

    const transition = prefersReducedMotion
      ? { duration: 0 }
      : { type: 'spring' as const, stiffness: 380, damping: 30 };

    Promise.all([
      animate(offsetX, offset.x, transition),
      animate(offsetY, offset.y, transition),
    ]).then(() => {
      const isInterrupted =
        offsetX.get() !== offset.x || offsetY.get() !== offset.y;

      if (isInterrupted) {
        return;
      }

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

    moveTo({ offset: { x, y }, edges });
  };

  const dockToEdge = (edge: LayoutCustomizationBarEdge) => {
    const edges = [
      edge,
      ...targetEdges.filter(
        (dockedEdge) =>
          isLayoutCustomizationBarVerticalAxisEdge(dockedEdge) !==
          isLayoutCustomizationBarVerticalAxisEdge(edge),
      ),
    ];

    moveTo({
      offset: getLayoutCustomizationBarDockedOffset({
        offset: { x: offsetX.get(), y: offsetY.get() },
        maxOffset,
        edges,
      }),
      edges,
    });
  };

  const returnHome = () =>
    moveTo({
      offset: getLayoutCustomizationBarHomeOffset({ maxOffset }),
      edges: HOME_EDGES,
      isHomeTarget: true,
    });

  return {
    offsetX,
    offsetY,
    maxOffset,
    dockedEdges: isMoving ? NO_EDGES : targetEdges,
    isHome: isHome && !isMoving,
    isMoving,
    startMoving,
    dockToClosestEdge,
    dockToEdge,
    returnHome,
  };
};
