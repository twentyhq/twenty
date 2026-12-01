import { type LayoutCustomizationBarEdge } from '@/layout-customization/types/LayoutCustomizationBarEdge';

type GetLayoutCustomizationBarDockedOffsetArgs = {
  offset: { x: number; y: number };
  maxOffset: { x: number; y: number };
  edges: LayoutCustomizationBarEdge[];
};

const clampOffset = (value: number, max: number) =>
  Math.min(Math.max(value, 0), Math.max(max, 0));

export const getLayoutCustomizationBarDockedOffset = ({
  offset,
  maxOffset,
  edges,
}: GetLayoutCustomizationBarDockedOffsetArgs) => ({
  x: edges.includes('left')
    ? 0
    : edges.includes('right')
      ? maxOffset.x
      : clampOffset(offset.x, maxOffset.x),
  y: edges.includes('top')
    ? 0
    : edges.includes('bottom')
      ? maxOffset.y
      : clampOffset(offset.y, maxOffset.y),
});
