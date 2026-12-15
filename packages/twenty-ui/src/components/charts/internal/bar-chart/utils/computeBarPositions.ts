import { type BarChartDatum } from '@ui/components/charts/internal/bar-chart/types/BarChartDatum';
import { type BarChartEnrichedKey } from '@ui/components/charts/internal/bar-chart/types/BarChartEnrichedKey';
import { type BarPosition } from '@ui/components/charts/internal/bar-chart/types/BarPosition';
import { computeBarPositionsByGroupMode } from '@ui/components/charts/internal/bar-chart/utils/computeBarPositionsByGroupMode';
import { computeShouldRoundFreeEndMap } from '@ui/components/charts/internal/bar-chart/utils/computeShouldRoundFreeEndMap';
import { getChartInnerDimensions } from '@ui/components/charts/internal/chart-core/utils/getChartInnerDimensions';
import { type ChartMargins } from '@ui/components/charts/internal/types/ChartMargins';
import { type BarChartLayout } from '@ui/components/charts/BarChart/types/BarChartLayout';

type ComputeBarPositionsParams = {
  data: BarChartDatum[];
  indexBy: string;
  keys: string[];
  enrichedKeysMap: Map<string, BarChartEnrichedKey>;
  chartWidth: number;
  chartHeight: number;
  margins: ChartMargins;
  layout: BarChartLayout;
  groupMode: 'grouped' | 'stacked';
  valueDomain: { min: number; max: number };
  innerPadding: number;
  includeZeroValues?: boolean;
};

export const computeBarPositions = ({
  data,
  indexBy,
  keys,
  enrichedKeysMap,
  chartWidth,
  chartHeight,
  margins,
  layout,
  groupMode,
  valueDomain,
  innerPadding,
  includeZeroValues = false,
}: ComputeBarPositionsParams): BarPosition[] => {
  const { innerWidth, innerHeight } = getChartInnerDimensions({
    chartWidth,
    chartHeight,
    margins,
  });

  if (innerWidth <= 0 || innerHeight <= 0) {
    return [];
  }

  const shouldRoundFreeEndMap = computeShouldRoundFreeEndMap({
    data,
    keys,
    indexBy,
    groupMode,
  });

  return computeBarPositionsByGroupMode({
    data,
    indexBy,
    keys,
    enrichedKeysMap,
    innerWidth,
    innerHeight,
    layout,
    groupMode,
    valueDomain,
    innerPadding,
    shouldRoundFreeEndMap,
    includeZeroValues,
  });
};
