import { useMemo } from 'react';

import { type ChartLegendItem } from '@ui/components/charts/internal/components/ChartLegend';
import { type PieChartDataItemWithColor } from '@ui/components/charts/internal/pie-chart/types/PieChartDataItem';
import { type PieChartEnrichedData } from '@ui/components/charts/internal/pie-chart/types/PieChartEnrichedData';
import { calculatePieChartPercentage } from '@ui/components/charts/internal/pie-chart/utils/calculatePieChartPercentage';
import { type GraphColorRegistry } from '@ui/utilities/color/internal/chart-palette/types/GraphColorRegistry';
import { buildAlphabeticalRankByKey } from '@ui/components/charts/internal/utils/buildAlphabeticalRankByKey';
import { getColorScheme } from '@ui/utilities/color/internal/chart-palette/utils/getColorScheme';
import { type ThemeColor } from '@ui/theme';

type UsePieChartDataProps = {
  data: PieChartDataItemWithColor[];
  colorRegistry: GraphColorRegistry;
  chartColor?: ThemeColor;
  hiddenKeys: string[];
};

export const usePieChartData = ({
  data,
  colorRegistry,
  chartColor,
  hiddenKeys,
}: UsePieChartDataProps) => {
  const allEnrichedData = useMemo((): PieChartEnrichedData[] => {
    const totalValue = data.reduce((sum, item) => sum + item.value, 0);

    const alphabeticalRankByKey = buildAlphabeticalRankByKey(
      data.map((item) => item.key),
    );

    return data.map((item) => ({
      ...item,
      colorScheme: getColorScheme({
        registry: colorRegistry,
        seriesColor: item.color,
        chartColor,
        colorKey: item.key,
        alphabeticalRankByKey,
      }),
      percentage: calculatePieChartPercentage(item.value, totalValue),
    }));
  }, [data, colorRegistry, chartColor]);

  const legendItems: ChartLegendItem[] = allEnrichedData.map((item) => ({
    id: item.key,
    label: item.key,
    color: item.colorScheme.solid,
  }));

  const enrichedData = allEnrichedData.filter(
    (item) => !hiddenKeys.includes(item.key),
  );

  return { enrichedData, legendItems };
};
