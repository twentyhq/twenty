import { BAR_CHART_CONSTANTS } from '@ui/components/charts/internal/bar-chart/constants/BarChartConstants';
import { computeMinHeightPerTick } from '@ui/components/charts/internal/bar-chart/utils/computeMinHeightPerTick';
import { type BarChartLayout } from '@ui/components/charts/BarChart/types/BarChartLayout';

type ComputeBarChartValueTickCountProps = {
  axisSize: number;
  axisFontSize: number;
  layout: BarChartLayout;
};

export const computeBarChartValueTickCount = ({
  axisSize,
  axisFontSize,
  layout,
}: ComputeBarChartValueTickCountProps): number => {
  const minTickSize =
    layout === 'vertical'
      ? computeMinHeightPerTick({ axisFontSize })
      : BAR_CHART_CONSTANTS.MINIMUM_WIDTH_PER_TICK;

  return Math.max(1, Math.floor(axisSize / minTickSize));
};
