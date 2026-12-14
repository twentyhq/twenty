import { type PieChartDataItemWithColor } from '@ui/components/charts/internal/pie-chart/types/PieChartDataItem';
import { type GraphColorScheme } from '@ui/utilities/color/internal/chart-palette/types/GraphColorScheme';

export type PieChartEnrichedData = PieChartDataItemWithColor & {
  colorScheme: GraphColorScheme;
  percentage: number;
};
