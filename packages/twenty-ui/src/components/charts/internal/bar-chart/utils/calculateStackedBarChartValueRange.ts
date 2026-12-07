import { type ChartValueRange } from '@ui/components/charts/internal/types/ChartValueRange';
import { calculateValueRangeFromValues } from '@ui/components/charts/internal/utils/calculateValueRangeFromValues';
import { type BarChartDatum } from '@ui/components/charts/internal/bar-chart/types/BarChartDatum';

export const calculateStackedBarChartValueRange = (
  data: BarChartDatum[],
  keys: string[],
): ChartValueRange => {
  const stackedValues: number[] = [];

  for (const item of data) {
    let positiveSummation = 0;
    let negativeSummation = 0;

    for (const key of keys) {
      const value = Number(item[key] ?? 0);
      if (Number.isNaN(value)) {
        continue;
      }

      if (value >= 0) {
        positiveSummation += value;
      } else {
        negativeSummation += value;
      }
    }

    stackedValues.push(positiveSummation, negativeSummation);
  }

  return calculateValueRangeFromValues(stackedValues);
};
