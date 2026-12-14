import { type ChartValueFormatter } from '@ui/components/charts/types/ChartValueFormatter';

const compactNumberFormat = new Intl.NumberFormat(undefined, {
  notation: 'compact',
  maximumFractionDigits: 1,
});

const standardNumberFormat = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 2,
});

export const formatChartValue: ChartValueFormatter = (value, context) =>
  context === 'axis'
    ? compactNumberFormat.format(value)
    : standardNumberFormat.format(value);
