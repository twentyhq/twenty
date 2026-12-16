import { isNumber } from '@sniptt/guards';

import { type LineChartSeriesWithColor } from '@ui/components/charts/internal/line-chart/types/LineChartSeriesWithColor';
import { type ChartDatum } from '@ui/components/charts/types/ChartDatum';
import { type ChartSeries } from '@ui/components/charts/types/ChartSeries';

// A key missing from a row skips the point; a null value draws a gap.
export const convertRowsToLineSeries = ({
  data,
  categoryKey,
  series,
}: {
  data: ChartDatum[];
  categoryKey: string;
  series: ChartSeries[];
}): LineChartSeriesWithColor[] =>
  series.map(({ key, label, color }) => ({
    key,
    label: label ?? key,
    color,
    data: data
      .filter((row) => key in row)
      .map((row) => ({
        x: String(row[categoryKey]),
        y: isNumber(row[key]) ? row[key] : null,
      })),
  }));
