import { getPointerPosition } from '@ui/components/charts/internal/chart-core/utils/getPointerPosition';
import { type BarChartSlice } from '@ui/components/charts/internal/bar-chart/types/BarChartSlice';
import { type BarChartSliceHoverData } from '@ui/components/charts/internal/bar-chart/types/BarChartSliceHoverData';
import { getSliceHoverDataFromPointerPosition } from '@ui/components/charts/internal/bar-chart/utils/getSliceHoverDataFromPointerPosition';
import { type ChartMargins } from '@ui/components/charts/internal/types/ChartMargins';
import { type MouseEvent } from 'react';

type GetSliceHoverDataFromMouseEventParams = {
  event: MouseEvent<HTMLDivElement>;
  margins: ChartMargins;
  innerWidth: number;
  innerHeight: number;
  slices: BarChartSlice[];
  isVerticalLayout: boolean;
};

export const getSliceHoverDataFromMouseEvent = ({
  event,
  margins,
  innerWidth,
  innerHeight,
  slices,
  isVerticalLayout,
}: GetSliceHoverDataFromMouseEventParams): BarChartSliceHoverData | null => {
  const { x: pointerPositionX, y: pointerPositionY } = getPointerPosition({
    event,
    element: event.currentTarget,
  });

  return getSliceHoverDataFromPointerPosition({
    pointerPositionX,
    pointerPositionY,
    margins,
    innerWidth,
    innerHeight,
    slices,
    isVerticalLayout,
  });
};
