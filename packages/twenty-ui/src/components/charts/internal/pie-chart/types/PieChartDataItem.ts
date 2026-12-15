import { type ThemeColor } from '@ui/theme';

export type PieChartDataItemWithColor = {
  key: string;
  value: number;
  color?: ThemeColor;
};
