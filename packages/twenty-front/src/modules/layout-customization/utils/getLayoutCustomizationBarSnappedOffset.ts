import { type LayoutCustomizationBarDimensions } from '@/layout-customization/types/LayoutCustomizationBarDimensions';
import { type LayoutCustomizationBarEdge } from '@/layout-customization/types/LayoutCustomizationBarEdge';
import { getLayoutCustomizationBarDockedOffset } from '@/layout-customization/utils/getLayoutCustomizationBarDockedOffset';
import { getLayoutCustomizationBarMaxOffset } from '@/layout-customization/utils/getLayoutCustomizationBarMaxOffset';

type GetLayoutCustomizationBarSnappedOffsetArgs = {
  offset: { x: number; y: number };
  barSize: LayoutCustomizationBarDimensions;
  viewportSize: LayoutCustomizationBarDimensions;
  gutter: number;
  cornerSnapDistance: number;
};

const getClosestEdge = (
  edges: LayoutCustomizationBarEdge[],
  distances: Record<LayoutCustomizationBarEdge, number>,
) =>
  edges.reduce((closest, edge) =>
    distances[edge] < distances[closest] ? edge : closest,
  );

export const getLayoutCustomizationBarSnappedOffset = ({
  offset,
  barSize,
  viewportSize,
  gutter,
  cornerSnapDistance,
}: GetLayoutCustomizationBarSnappedOffsetArgs) => {
  const maxOffset = getLayoutCustomizationBarMaxOffset({
    barSize,
    viewportSize,
    gutter,
  });

  const distances: Record<LayoutCustomizationBarEdge, number> = {
    top: offset.y,
    bottom: maxOffset.y - offset.y,
    left: offset.x,
    right: maxOffset.x - offset.x,
  };

  const closestVerticalEdge = getClosestEdge(['top', 'bottom'], distances);
  const closestHorizontalEdge = getClosestEdge(['left', 'right'], distances);

  const isVerticalEdgeClosest =
    distances[closestVerticalEdge] <= distances[closestHorizontalEdge];

  const edges: LayoutCustomizationBarEdge[] = [];

  if (
    isVerticalEdgeClosest ||
    distances[closestVerticalEdge] < cornerSnapDistance
  ) {
    edges.push(closestVerticalEdge);
  }

  if (
    !isVerticalEdgeClosest ||
    distances[closestHorizontalEdge] < cornerSnapDistance
  ) {
    edges.push(closestHorizontalEdge);
  }

  return {
    ...getLayoutCustomizationBarDockedOffset({ offset, maxOffset, edges }),
    edges,
  };
};
