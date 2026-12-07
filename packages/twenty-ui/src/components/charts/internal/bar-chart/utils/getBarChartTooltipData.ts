import { type ChartTooltipItem } from '@ui/components/charts/internal/components/ChartTooltip';
import { type BarChartDatum } from '@ui/components/charts/internal/bar-chart/types/BarChartDatum';
import { type BarChartEnrichedKey } from '@ui/components/charts/internal/bar-chart/types/BarChartEnrichedKey';
import { type BarChartSlice } from '@ui/components/charts/internal/bar-chart/types/BarChartSlice';

type GetBarChartTooltipDataParameters = {
  slice: BarChartSlice;
  dataByIndexValue: Map<string, BarChartDatum>;
  enrichedKeys: BarChartEnrichedKey[];
  formatValue: (value: number) => string;
};

type BarChartTooltipData = {
  tooltipItems: ChartTooltipItem[];
  indexLabel: string;
};

export const getBarChartTooltipData = ({
  slice,
  dataByIndexValue,
  enrichedKeys,
  formatValue,
}: GetBarChartTooltipDataParameters): BarChartTooltipData | null => {
  const dataRow = dataByIndexValue.get(slice.indexValue);

  if (!dataRow) {
    return null;
  }

  const tooltipItems = enrichedKeys.map((enrichedKey) => {
    const seriesValue = Number(dataRow[enrichedKey.key] ?? 0);
    return {
      key: enrichedKey.key,
      label: enrichedKey.label,
      formattedValue: formatValue(seriesValue),
      value: seriesValue,
      dotColor: enrichedKey.colorScheme.solid,
    };
  });

  return {
    tooltipItems,
    indexLabel: slice.indexValue,
  };
};
