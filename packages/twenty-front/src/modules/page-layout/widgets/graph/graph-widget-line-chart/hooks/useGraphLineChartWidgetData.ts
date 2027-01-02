import { useGraphChartQueryInput } from '@/page-layout/widgets/graph/hooks/useGraphChartQueryInput';
import { getGraphChartColors } from '@/page-layout/widgets/graph/utils/getGraphChartColors';
import { type LineChartSeriesWithColor } from '@/page-layout/widgets/graph/graph-widget-line-chart/types/LineChartSeriesWithColor';
import { useQuery } from '@apollo/client/react';
import {
  LineChartDataDocument,
  type LineChartConfiguration,
  type LineChartDataPoint,
  type LineChartSeries,
} from '~/generated-metadata/graphql';

type UseGraphLineChartWidgetDataProps = {
  widgetId: string;
  objectMetadataItemId: string;
  configuration: LineChartConfiguration;
};

export const useGraphLineChartWidgetData = ({
  widgetId,
  objectMetadataItemId,
  configuration,
}: UseGraphLineChartWidgetDataProps) => {
  const { objectMetadataItem, input } = useGraphChartQueryInput({
    widgetId,
    objectMetadataItemId,
    configuration,
  });

  const {
    data: queryData,
    loading,
    error,
  } = useQuery(LineChartDataDocument, {
    variables: { input },
  });

  const formattedToRawLookup = queryData?.lineChartData?.formattedToRawLookup
    ? new Map(Object.entries(queryData.lineChartData.formattedToRawLookup))
    : new Map();

  const secondaryAxisField = objectMetadataItem.fields.find(
    (field) => field.id === configuration.secondaryAxisGroupByFieldMetadataId,
  );

  const { colorMode, getItemColor } = getGraphChartColors({
    color: configuration.color,
    colorFieldMetadataItem: secondaryAxisField,
    formattedToRawLookup,
  });

  const series = queryData?.lineChartData?.series?.map(
    (seriesItem: LineChartSeries): LineChartSeriesWithColor => {
      return {
        key: seriesItem.key,
        label: seriesItem.label,
        color: getItemColor(seriesItem.key),
        data: seriesItem.data.map(
          (point: LineChartDataPoint): LineChartDataPoint => ({
            x: point.x,
            y: point.y,
          }),
        ),
      };
    },
  );

  return {
    series: series ?? [],
    showDataLabels: configuration.displayDataLabel ?? false,
    showLegend: configuration.displayLegend ?? true,
    hasTooManyGroups: queryData?.lineChartData?.hasTooManyGroups ?? false,
    colorMode,
    formattedToRawLookup,
    objectMetadataItem,
    xAxisLabel: queryData?.lineChartData?.xAxisLabel ?? '',
    yAxisLabel: queryData?.lineChartData?.yAxisLabel ?? '',
    loading,
    error,
  };
};
