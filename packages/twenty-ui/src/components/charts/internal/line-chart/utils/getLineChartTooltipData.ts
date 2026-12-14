import { type ChartTooltipItem } from '@ui/components/charts/internal/components/ChartTooltip';
import { type LineChartEnrichedSeries } from '@ui/components/charts/internal/line-chart/types/LineChartEnrichedSeries';
import { type LineSeries, type SliceTooltipProps } from '@nivo/line';
import { isDefined } from '@ui/utilities/utils/isDefined';

type GetLineChartTooltipDataParameters = {
  slice: SliceTooltipProps<LineSeries>['slice'];
  enrichedSeries: LineChartEnrichedSeries[];
  formatValue: (value: number) => string;
  isStacked?: boolean;
};

type LineChartTooltipData = {
  items: ChartTooltipItem[];
  indexLabel: string | undefined;
};

export const getLineChartTooltipData = ({
  slice,
  enrichedSeries,
  formatValue,
  isStacked = false,
}: GetLineChartTooltipDataParameters): LineChartTooltipData => {
  const enrichedSeriesMap = new Map(
    enrichedSeries.map((series) => [series.key, series]),
  );

  if (!isDefined(slice.points) || slice.points.length === 0) {
    return {
      items: [],
      indexLabel: undefined,
    };
  }

  const seriesIndexMap = new Map(
    enrichedSeries.map((series, index) => [series.key, index]),
  );

  const getPointValue = (point: (typeof slice.points)[number]) =>
    Number(point.data.y ?? point.y ?? 0);

  const getSeriesIndex = (seriesId: string) =>
    seriesIndexMap.get(seriesId) ?? seriesIndexMap.size;

  const sortedPoints = [...slice.points].sort((a, b) => {
    if (!isStacked) {
      const valueDiff = getPointValue(b) - getPointValue(a);
      if (valueDiff !== 0) {
        return valueDiff;
      }
    }
    return (
      getSeriesIndex(String(a.seriesId)) - getSeriesIndex(String(b.seriesId))
    );
  });

  const tooltipItems = sortedPoints
    .map((point) => {
      const enrichedSeriesItem = enrichedSeriesMap.get(String(point.seriesId));
      if (!enrichedSeriesItem) {
        return null;
      }

      const value = getPointValue(point);
      return {
        key: enrichedSeriesItem.key,
        label: enrichedSeriesItem.label,
        formattedValue: formatValue(value),
        value,
        dotColor: enrichedSeriesItem.colorScheme.solid,
      };
    })
    .filter(isDefined);

  const xValue = slice.points[0]?.data?.x;

  return {
    items: tooltipItems,
    indexLabel: isDefined(xValue) ? String(xValue) : undefined,
  };
};
