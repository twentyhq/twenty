import { computeBandScale } from '@ui/components/charts/internal/chart-core/utils/computeBandScale';
import { computeValueScale } from '@ui/components/charts/internal/chart-core/utils/computeValueScale';
import { BAR_CHART_CONSTANTS } from '@ui/components/charts/internal/bar-chart/constants/BarChartConstants';
import { type BarChartDatum } from '@ui/components/charts/internal/bar-chart/types/BarChartDatum';
import { type BarChartLayout } from '@ui/components/charts/BarChart/types/BarChartLayout';

export type BarPositionContext = {
  isVertical: boolean;
  dataLength: number;
  keysLength: number;
  categoryStep: number;
  categoryWidth: number;
  outerPadding: number;
  valueAxisLength: number;
  valueToPixel: (value: number) => number;
  zeroPixel: number;
};

type ComputeBarPositionContextParams = {
  data: BarChartDatum[];
  keys: string[];
  innerWidth: number;
  innerHeight: number;
  layout: BarChartLayout;
  valueDomain: { min: number; max: number };
};

export const computeBarPositionContext = ({
  data,
  keys,
  innerWidth,
  innerHeight,
  layout,
  valueDomain,
}: ComputeBarPositionContextParams): BarPositionContext | null => {
  const dataLength = data.length;
  const keysLength = keys.length;
  const isVertical = layout === 'vertical';

  if (dataLength === 0 || keysLength === 0) {
    return null;
  }

  const categoryAxisLength = isVertical ? innerWidth : innerHeight;
  const valueAxisLength = isVertical ? innerHeight : innerWidth;

  const { step, bandwidth, offset } = computeBandScale({
    axisLength: categoryAxisLength,
    count: dataLength,
    padding: BAR_CHART_CONSTANTS.OUTER_PADDING_RATIO,
    outerPaddingPx: BAR_CHART_CONSTANTS.OUTER_PADDING_PX,
  });

  const { valueToPixel } = computeValueScale({
    domain: valueDomain,
    axisLength: valueAxisLength,
  });

  return {
    isVertical,
    dataLength,
    keysLength,
    categoryStep: step,
    categoryWidth: bandwidth,
    outerPadding: offset,
    valueAxisLength,
    valueToPixel,
    zeroPixel: valueToPixel(0),
  };
};
