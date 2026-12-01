import { animate, useMotionValue, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';

import { LAYOUT_CUSTOMIZATION_BAR_CORNER_SNAP_DISTANCE } from '@/layout-customization/constants/LayoutCustomizationBarCornerSnapDistance';
import { type LayoutCustomizationBarDimensions } from '@/layout-customization/types/LayoutCustomizationBarDimensions';
import { type LayoutCustomizationBarEdge } from '@/layout-customization/types/LayoutCustomizationBarEdge';
import { getLayoutCustomizationBarDockedOffset } from '@/layout-customization/utils/getLayoutCustomizationBarDockedOffset';
import { getLayoutCustomizationBarMaxOffset } from '@/layout-customization/utils/getLayoutCustomizationBarMaxOffset';
import { getLayoutCustomizationBarSnappedOffset } from '@/layout-customization/utils/getLayoutCustomizationBarSnappedOffset';

const HOME_EDGES: LayoutCustomizationBarEdge[] = ['top', 'left'];

const isVerticalAxisEdge = (edge: LayoutCustomizationBarEdge) =>
  edge === 'top' || edge === 'bottom';

type UseLayoutCustomizationBarDockingParams = {
  barSize: LayoutCustomizationBarDimensions;
  viewportSize: LayoutCustomizationBarDimensions;
  gutter: number;
};

type MoveToParams = {
  offset: { x: number; y: number };
  edges: LayoutCustomizationBarEdge[];
};

export const useLayoutCustomizationBarDocking = ({
  barSize,
  viewportSize,
  gutter,
}: UseLayoutCustomizationBarDockingParams) => {
  const prefersReducedMotion = useReducedMotion();
  const offsetX = useMotionValue(0);
  const offsetY = useMotionValue(0);
  const [dockedEdges, setDockedEdges] =
    useState<LayoutCustomizationBarEdge[]>(HOME_EDGES);
  const [isMoving, setIsMoving] = useState(false);
  const [targetEdges, setTargetEdges] =
    useState<LayoutCustomizationBarEdge[]>(HOME_EDGES);

  const maxOffset = getLayoutCustomizationBarMaxOffset({
    barSize,
    viewportSize,
    gutter,
  });

  useEffect(() => {
    if (isMoving || dockedEdges.length === 0) {
      return;
    }

    const docked = getLayoutCustomizationBarDockedOffset({
      offset: { x: offsetX.get(), y: offsetY.get() },
      maxOffset: { x: maxOffset.x, y: maxOffset.y },
      edges: dockedEdges,
    });

    offsetX.set(docked.x);
    offsetY.set(docked.y);
  }, [maxOffset.x, maxOffset.y, dockedEdges, isMoving, offsetX, offsetY]);

  const startMoving = () => {
    setTargetEdges([]);
    setIsMoving(true);
    setDockedEdges([]);
  };

  const moveTo = ({ offset, edges }: MoveToParams) => {
    startMoving();
    setTargetEdges(edges);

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

    moveTo({ offset: { x, y }, edges });
  };

  const dockToEdge = (edge: LayoutCustomizationBarEdge) => {
    const edges = [
      edge,
      ...targetEdges.filter(
        (dockedEdge) =>
          isVerticalAxisEdge(dockedEdge) !== isVerticalAxisEdge(edge),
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
    moveTo({ offset: { x: 0, y: 0 }, edges: HOME_EDGES });

  return {
    offsetX,
    offsetY,
    maxOffset,
    dockedEdges,
    isMoving,
    startMoving,
    dockToClosestEdge,
    dockToEdge,
    returnHome,
  };
};
