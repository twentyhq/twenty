import { type ChartValueFormatContext } from '@ui/components/charts/types/ChartValueFormatContext';

export type ChartValueFormatter = (
  value: number,
  context: ChartValueFormatContext,
) => string;
