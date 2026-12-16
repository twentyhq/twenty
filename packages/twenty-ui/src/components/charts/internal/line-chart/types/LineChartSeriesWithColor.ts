import { type LineChartDataPoint } from '@ui/components/charts/internal/line-chart/types/LineChartDataPoint';
import { type ThemeColor } from '@ui/theme';

export type LineChartSeriesWithColor = {
  key: string;
  label: string;
  color?: ThemeColor;
  data: LineChartDataPoint[];
};
