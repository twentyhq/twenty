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
  edges: LayoutCustomizationBarEdge[];
} => {
  const homeLeft = (viewportSize.width - barSize.width) / 2;

  const left = homeLeft + offset.x;
  const top = gutter + offset.y;

  const distanceToLeft = left - gutter;
  const distanceToRight = viewportSize.width - gutter - (left + barSize.width);
  const distanceToTop = top - gutter;
  const distanceToBottom =
    viewportSize.height - gutter - (top + barSize.height);

  const edges: LayoutCustomizationBarEdge[] = [];
  let x = offset.x;
  let y = offset.y;

  if (Math.min(distanceToTop, distanceToBottom) < snapDistance) {
    if (distanceToTop <= distanceToBottom) {
      y = 0;
      edges.push('top');
    } else {
      y = viewportSize.height - gutter * 2 - barSize.height;
      edges.push('bottom');
    }
  }

  if (Math.min(distanceToLeft, distanceToRight) < snapDistance) {
    if (distanceToLeft <= distanceToRight) {
      x = gutter - homeLeft;
      edges.push('left');
    } else {
      x = viewportSize.width - gutter - barSize.width - homeLeft;
      edges.push('right');
    }
  }

  return { x, y, edges };
};
