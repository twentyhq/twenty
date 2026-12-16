import { formatChartValue } from '@ui/components/charts/internal/utils/formatChartValue';
import { type ChartValueFormatter } from '@ui/components/charts/types/ChartValueFormatter';

export const getChartValueFormatters = (
  formatValue: ChartValueFormatter = formatChartValue,
) => ({
  formatAxisValue: (value: number) => formatValue(value, 'axis'),
  formatLabelValue: (value: number) => formatValue(value, 'label'),
  formatTooltipValue: (value: number) => formatValue(value, 'tooltip'),
});
