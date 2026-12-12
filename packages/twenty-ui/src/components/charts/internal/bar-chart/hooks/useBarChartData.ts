import { useMemo } from 'react';

import { type ChartLegendItem } from '@ui/components/charts/internal/components/ChartLegend';
import { type BarChartEnrichedKey } from '@ui/components/charts/internal/bar-chart/types/BarChartEnrichedKey';
import { type GraphColorRegistry } from '@ui/utilities/color/internal/chart-palette/types/GraphColorRegistry';
import { buildAlphabeticalRankByKey } from '@ui/components/charts/internal/utils/buildAlphabeticalRankByKey';
import { getColorScheme } from '@ui/utilities/color/internal/chart-palette/utils/getColorScheme';
import { type ChartSeries } from '@ui/components/charts/types/ChartSeries';
import { type ThemeColor } from '@ui/theme';

type UseBarChartDataProps = {
  series: ChartSeries[];
  colorRegistry: GraphColorRegistry;
  chartColor?: ThemeColor;
  hiddenKeys: string[];
};

export const useBarChartData = ({
  series,
  colorRegistry,
  chartColor,
  hiddenKeys,
}: UseBarChartDataProps) => {
  const allEnrichedKeys = useMemo((): BarChartEnrichedKey[] => {
    const alphabeticalRankByKey = buildAlphabeticalRankByKey(
      series.map(({ key }) => key),
    );

    return series.map(({ key, label, color }) => ({
      key,
      label: label ?? key,
      colorScheme: getColorScheme({
        registry: colorRegistry,
        seriesColor: color,
        chartColor,
        colorKey: key,
        alphabeticalRankByKey,
      }),
    }));
  }, [series, colorRegistry, chartColor]);

  const legendItems: ChartLegendItem[] = allEnrichedKeys.map((item) => ({
    id: item.key,
    label: item.label,
    color: item.colorScheme.solid,
  }));

  const enrichedKeys = allEnrichedKeys.filter(
    (item) => !hiddenKeys.includes(item.key),
  );

  const visibleKeys = enrichedKeys.map((item) => item.key);

  const enrichedKeysMap = useMemo(
    () => new Map(allEnrichedKeys.map((item) => [item.key, item])),
    [allEnrichedKeys],
  );

  return { enrichedKeysMap, enrichedKeys, legendItems, visibleKeys };
};
