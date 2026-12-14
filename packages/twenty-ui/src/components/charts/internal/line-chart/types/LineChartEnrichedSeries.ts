import { type LineChartSeriesWithColor } from '@ui/components/charts/internal/line-chart/types/LineChartSeriesWithColor';
import { type GraphColorScheme } from '@ui/utilities/color/internal/chart-palette/types/GraphColorScheme';

export type LineChartEnrichedSeries = LineChartSeriesWithColor & {
  colorScheme: GraphColorScheme;
  areaFillId: string;
  label: string;
};
