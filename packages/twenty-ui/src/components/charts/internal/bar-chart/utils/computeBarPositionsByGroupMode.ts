import { type BarChartDatum } from '@ui/components/charts/internal/bar-chart/types/BarChartDatum';
import { type BarChartEnrichedKey } from '@ui/components/charts/internal/bar-chart/types/BarChartEnrichedKey';
import { type BarPosition } from '@ui/components/charts/internal/bar-chart/types/BarPosition';
import { computeBarPositionContext } from '@ui/components/charts/internal/bar-chart/utils/computeBarPositionContext';
import { computeGroupedBarPositions } from '@ui/components/charts/internal/bar-chart/utils/computeGroupedBarPositions';
import { computeStackedBarPositions } from '@ui/components/charts/internal/bar-chart/utils/computeStackedBarPositions';
import { type BarChartLayout } from '@ui/components/charts/BarChart/types/BarChartLayout';

type ComputeBarPositionsByGroupModeParams = {
  data: BarChartDatum[];
  indexBy: string;
  keys: string[];
  enrichedKeysMap: Map<string, BarChartEnrichedKey>;
  innerWidth: number;
  innerHeight: number;
  layout: BarChartLayout;
  groupMode: 'grouped' | 'stacked';
  valueDomain: { min: number; max: number };
  innerPadding: number;
  shouldRoundFreeEndMap: Map<string, boolean> | null;
  includeZeroValues?: boolean;
};

export const computeBarPositionsByGroupMode = ({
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
  includeZeroValues = false,
}: ComputeBarPositionsByGroupModeParams): BarPosition[] => {
  const ctx = computeBarPositionContext({
    data,
    keys,
    innerWidth,
    innerHeight,
    layout,
    valueDomain,
  });

  if (!ctx) {
    return [];
  }

  if (groupMode === 'stacked') {
    return computeStackedBarPositions({
      ctx,
      data,
      indexBy,
      keys,
      enrichedKeysMap,
      valueDomain,
      shouldRoundFreeEndMap,
      includeZeroValues,
    });
  }

  return computeGroupedBarPositions({
    ctx,
    data,
    indexBy,
    keys,
    enrichedKeysMap,
    innerPadding,
    shouldRoundFreeEndMap,
    includeZeroValues,
  });
};
