import { type LineChartSeriesWithColor } from '@/page-layout/widgets/graph/graph-widget-line-chart/types/LineChartSeriesWithColor';
import { type ChartDatum } from 'twenty-ui/components/charts';

export const LINE_CHART_CATEGORY_KEY = '__category';

// A series without a point at some x must not get a key in that row: a missing
// key skips the point, while null draws a gap.
export const convertLineChartSeriesToRows = (
  series: LineChartSeriesWithColor[],
): ChartDatum[] => {
  const rowsByCategory = new Map<string, ChartDatum>();

  for (const lineSeries of series) {
    for (const point of lineSeries.data) {
      const category = String(point.x);
      const row = rowsByCategory.get(category) ?? {
        [LINE_CHART_CATEGORY_KEY]: category,
      };

      row[lineSeries.key] = point.y;
      rowsByCategory.set(category, row);
    }
  }

  return [...rowsByCategory.values()];
};
