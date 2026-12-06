import { type BarPosition } from '@ui/components/charts/internal/bar-chart/types/BarPosition';

export type BarChartSlice = {
  indexValue: string;
  bars: BarPosition[];
  sliceLeft: number;
  sliceRight: number;
  sliceCenter: number;
};
