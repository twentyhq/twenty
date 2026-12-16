import { type ChartValueRange } from '@ui/components/charts/internal/types/ChartValueRange';
import { calculateValueRangeFromValues } from '@ui/components/charts/internal/utils/calculateValueRangeFromValues';
import { type BarChartDatum } from '@ui/components/charts/internal/bar-chart/types/BarChartDatum';

export const calculateValueRangeFromBarChartKeys = (
  data: BarChartDatum[],
  keys: string[],
): ChartValueRange => {
  const values: number[] = [];

  for (const item of data) {
    for (const key of keys) {
      const value = Number(item[key] ?? 0);
      values.push(value);
    }
  }

  return calculateValueRangeFromValues(values);
};
