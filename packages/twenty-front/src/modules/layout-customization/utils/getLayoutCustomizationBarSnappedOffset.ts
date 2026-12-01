import { type LayoutCustomizationBarEdge } from '@/layout-customization/types/LayoutCustomizationBarEdge';

type GetLayoutCustomizationBarSnappedOffsetArgs = {
  offset: { x: number; y: number };
  barSize: { width: number; height: number };
  viewportSize: { width: number; height: number };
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
  const maxX = viewportSize.width - gutter * 2 - barSize.width;
  const maxY = viewportSize.height - gutter * 2 - barSize.height;

  const distances: Record<LayoutCustomizationBarEdge, number> = {
    top: offset.y,
    bottom: maxY - offset.y,
    left: offset.x,
    right: maxX - offset.x,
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

  const x = edges.includes('left')
    ? 0
    : edges.includes('right')
      ? maxX
      : offset.x;
  const y = edges.includes('top')
    ? 0
    : edges.includes('bottom')
      ? maxY
      : offset.y;

  return { x, y, edges };
};
