import { BAR_CHART_CONSTANTS } from '@ui/components/charts/internal/bar-chart/constants/BarChartConstants';

export const computeMinHeightPerTick = ({
  axisFontSize,
}: {
  axisFontSize: number;
}): number => {
  return axisFontSize * BAR_CHART_CONSTANTS.MIN_TICK_SPACING_HEIGHT_RATIO;
};
