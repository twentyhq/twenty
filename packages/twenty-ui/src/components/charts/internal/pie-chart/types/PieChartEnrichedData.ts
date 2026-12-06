import { type PieChartDataItemWithColor } from '@ui/components/charts/internal/pie-chart/types/PieChartDataItem';
import { type GraphColorScheme } from '@ui/components/charts/internal/types/GraphColorScheme';

export type PieChartEnrichedData = PieChartDataItemWithColor & {
  colorScheme: GraphColorScheme;
  percentage: number;
};
