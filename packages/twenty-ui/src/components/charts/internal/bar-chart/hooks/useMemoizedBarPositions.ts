import { type BarChartEnrichedKey } from '@ui/components/charts/internal/bar-chart/types/BarChartEnrichedKey';
import { type BarChartDatum } from '@ui/components/charts/internal/bar-chart/types/BarChartDatum';
import { type BarPosition } from '@ui/components/charts/internal/bar-chart/types/BarPosition';
import { computeBarPositions } from '@ui/components/charts/internal/bar-chart/utils/computeBarPositions';
import { type ChartMargins } from '@ui/components/charts/internal/types/ChartMargins';
import { useMemo } from 'react';
import { type BarChartLayout } from '@ui/components/charts/BarChart/types/BarChartLayout';

type UseBarPositionsParams = {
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
  enabled?: boolean;
};

export const useMemoizedBarPositions = ({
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
  enabled = true,
}: UseBarPositionsParams): BarPosition[] => {
  return useMemo(() => {
    if (!enabled) {
      return [];
    }

    return computeBarPositions({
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
      includeZeroValues,
    });
  }, [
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
    includeZeroValues,
    enabled,
  ]);
};
