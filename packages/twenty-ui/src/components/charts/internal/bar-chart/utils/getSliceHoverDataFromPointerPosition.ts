import { isPointInChartArea } from '@ui/components/charts/internal/chart-core/utils/isPointInChartArea';
import { type BarChartSlice } from '@ui/components/charts/internal/bar-chart/types/BarChartSlice';
import { type BarChartSliceHoverData } from '@ui/components/charts/internal/bar-chart/types/BarChartSliceHoverData';
import { computeSliceTooltipPosition } from '@ui/components/charts/internal/bar-chart/utils/computeSliceTooltipPosition';
import { findSliceAtPosition } from '@ui/components/charts/internal/bar-chart/utils/findSliceAtPosition';
import { type ChartMargins } from '@ui/components/charts/internal/types/ChartMargins';

type GetSliceHoverDataFromPointerPositionParams = {
  pointerPositionX: number;
  pointerPositionY: number;
  margins: ChartMargins;
  innerWidth: number;
  innerHeight: number;
  slices: BarChartSlice[];
  isVerticalLayout: boolean;
};

export const getSliceHoverDataFromPointerPosition = ({
  pointerPositionX,
  pointerPositionY,
  margins,
  innerWidth,
  innerHeight,
  slices,
  isVerticalLayout,
}: GetSliceHoverDataFromPointerPositionParams): BarChartSliceHoverData | null => {
  const relativePointerPositionX = pointerPositionX - margins.left;
  const relativePointerPositionY = pointerPositionY - margins.top;

  if (
    !isPointInChartArea({
      x: relativePointerPositionX,
      y: relativePointerPositionY,
      innerWidth,
      innerHeight,
    })
  ) {
    return null;
  }

  const slice = findSliceAtPosition({
    mouseX: relativePointerPositionX,
    mouseY: relativePointerPositionY,
    slices,
    isVerticalLayout,
  });

  if (!slice) {
    return null;
  }

  const { offsetLeft, offsetTop } = computeSliceTooltipPosition({
    slice,
    margins,
    innerHeight,
    isVertical: isVerticalLayout,
  });

  return { slice, offsetLeft, offsetTop };
};
