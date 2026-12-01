import { type LayoutCustomizationBarEdge } from '@/layout-customization/types/LayoutCustomizationBarEdge';

type GetLayoutCustomizationBarSnappedOffsetArgs = {
  offset: { x: number; y: number };
  barSize: { width: number; height: number };
  viewportSize: { width: number; height: number };
  gutter: number;
  snapDistance: number;
};

export const getLayoutCustomizationBarSnappedOffset = ({
  offset,
  barSize,
  viewportSize,
  gutter,
  snapDistance,
}: GetLayoutCustomizationBarSnappedOffsetArgs): {
  x: number;
  y: number;
  edge: LayoutCustomizationBarEdge | null;
} => {
  const homeLeft = (viewportSize.width - barSize.width) / 2;

  const left = homeLeft + offset.x;
  const top = gutter + offset.y;

  const distances: Record<LayoutCustomizationBarEdge, number> = {
    left: left - gutter,
    right: viewportSize.width - gutter - (left + barSize.width),
    top: top - gutter,
    bottom: viewportSize.height - gutter - (top + barSize.height),
  };

  const closestEdge = (
    Object.keys(distances) as LayoutCustomizationBarEdge[]
  ).reduce((closest, edge) =>
    distances[edge] < distances[closest] ? edge : closest,
  );

  if (distances[closestEdge] >= snapDistance) {
    return { x: offset.x, y: offset.y, edge: null };
  }

  switch (closestEdge) {
    case 'top':
      return { x: offset.x, y: 0, edge: 'top' };
    case 'bottom':
      return {
        x: offset.x,
        y: viewportSize.height - gutter * 2 - barSize.height,
        edge: 'bottom',
      };
    case 'left':
      return { x: gutter - homeLeft, y: offset.y, edge: 'left' };
    case 'right':
      return {
        x: viewportSize.width - gutter - barSize.width - homeLeft,
        y: offset.y,
        edge: 'right',
      };
  }
};
