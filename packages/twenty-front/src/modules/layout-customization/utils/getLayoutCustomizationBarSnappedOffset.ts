import { type LayoutCustomizationBarDimensions } from '@/layout-customization/types/LayoutCustomizationBarDimensions';
import { type LayoutCustomizationBarEdge } from '@/layout-customization/types/LayoutCustomizationBarEdge';
import { getLayoutCustomizationBarDockedOffset } from '@/layout-customization/utils/getLayoutCustomizationBarDockedOffset';
import { getLayoutCustomizationBarMaxOffset } from '@/layout-customization/utils/getLayoutCustomizationBarMaxOffset';

type GetLayoutCustomizationBarSnappedOffsetParams = {
  offset: { x: number; y: number };
  barSize: LayoutCustomizationBarDimensions;
  viewportSize: LayoutCustomizationBarDimensions;
  gutter: number;
  cornerSnapDistance: number;
};

export const getLayoutCustomizationBarSnappedOffset = ({
  offset,
  barSize,
  viewportSize,
  gutter,
  cornerSnapDistance,
}: GetLayoutCustomizationBarSnappedOffsetParams) => {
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

  const closestVerticalEdge = offset.y <= maxOffset.y / 2 ? 'top' : 'bottom';
  const closestHorizontalEdge = offset.x <= maxOffset.x / 2 ? 'left' : 'right';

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
