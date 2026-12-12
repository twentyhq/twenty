import { type LayoutCustomizationBarEdge } from '@/layout-customization/types/LayoutCustomizationBarEdge';

type GetLayoutCustomizationBarDockedOffsetParams = {
  offset: { x: number; y: number };
  maxOffset: { x: number; y: number };
  edges: LayoutCustomizationBarEdge[];
};

type GetDockedAxisOffsetParams = {
  offset: number;
  maxOffset: number;
  isDockedToStart: boolean;
  isDockedToEnd: boolean;
};

const getDockedAxisOffset = ({
  offset,
  maxOffset,
  isDockedToStart,
  isDockedToEnd,
}: GetDockedAxisOffsetParams) => {
  if (isDockedToStart) {
    return 0;
  }

  if (isDockedToEnd) {
    return maxOffset;
  }

  return Math.min(Math.max(offset, 0), maxOffset);
};

export const getLayoutCustomizationBarDockedOffset = ({
  offset,
  maxOffset,
  edges,
}: GetLayoutCustomizationBarDockedOffsetParams) => ({
  x: getDockedAxisOffset({
    offset: offset.x,
    maxOffset: maxOffset.x,
    isDockedToStart: edges.includes('left'),
    isDockedToEnd: edges.includes('right'),
  }),
  y: getDockedAxisOffset({
    offset: offset.y,
    maxOffset: maxOffset.y,
    isDockedToStart: edges.includes('top'),
    isDockedToEnd: edges.includes('bottom'),
  }),
});
