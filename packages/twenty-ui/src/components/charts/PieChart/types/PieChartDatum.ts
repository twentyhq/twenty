import { type ThemeColor } from '@ui/theme';

export type PieChartDatum = {
  category: string;
  value: number;
  color?: ThemeColor;
};
