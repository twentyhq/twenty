import { type LineChartSeriesWithColor } from '@ui/components/charts/internal/line-chart/types/LineChartSeriesWithColor';
import { type ChartValueRange } from '@ui/components/charts/internal/types/ChartValueRange';
import { calculateValueRangeFromValues } from '@ui/components/charts/internal/utils/calculateValueRangeFromValues';

export const calculateValueRangeFromLineChartSeries = (
  data: Pick<LineChartSeriesWithColor, 'data'>[],
): ChartValueRange => {
  const values: number[] = [];

  for (const series of data) {
    for (const point of series.data) {
      const value = Number(point.y);
      values.push(value);
    }
  }

  return calculateValueRangeFromValues(values);
};
