import { useGraphChartQueryInput } from '@/page-layout/widgets/graph/hooks/useGraphChartQueryInput';
import { getGraphChartColors } from '@/page-layout/widgets/graph/utils/getGraphChartColors';
import { type BarChartSeriesWithColor } from '@/page-layout/widgets/graph/graph-widget-bar-chart/types/BarChartSeries';
import { getEffectiveGroupMode } from '@/page-layout/widgets/graph/graph-widget-bar-chart/utils/getEffectiveGroupMode';
import { type BarChartDatum } from '@/page-layout/widgets/graph/graph-widget-bar-chart/types/BarChartDatum';
import { useQuery } from '@apollo/client/react';
import { isDefined } from 'twenty-shared/utils';
import {
  BarChartDataDocument,
  type BarChartConfiguration,
  type BarChartSeries,
} from '~/generated-metadata/graphql';

type UseGraphBarChartWidgetDataProps = {
  widgetId: string;
  objectMetadataItemId: string;
  configuration: BarChartConfiguration;
};

export const useGraphBarChartWidgetData = ({
  widgetId,
  objectMetadataItemId,
  configuration,
}: UseGraphBarChartWidgetDataProps) => {
  const { objectMetadataItem, input } = useGraphChartQueryInput({
    widgetId,
    objectMetadataItemId,
    configuration,
  });

  const {
    data: queryData,
    previousData,
    loading,
    error,
  } = useQuery(BarChartDataDocument, {
    variables: { input },
  });

  const effectiveQueryData = queryData ?? previousData;

  const indexBy = effectiveQueryData?.barChartData?.indexBy ?? 'id';
  const keys = effectiveQueryData?.barChartData?.keys ?? [];
  const chartData =
    (effectiveQueryData?.barChartData?.data as BarChartDatum[]) ?? [];

  const formattedToRawLookup = effectiveQueryData?.barChartData
    ?.formattedToRawLookup
    ? new Map(
        Object.entries(effectiveQueryData.barChartData.formattedToRawLookup),
      )
    : new Map();

  const colorDeterminingFieldId = isDefined(
    configuration.secondaryAxisGroupByFieldMetadataId,
  )
    ? configuration.secondaryAxisGroupByFieldMetadataId
    : configuration.primaryAxisGroupByFieldMetadataId;

  const colorDeterminingField = objectMetadataItem.fields.find(
    (field) => field.id === colorDeterminingFieldId,
  );

  const { colorMode, getItemColor } = getGraphChartColors({
    color: configuration.color,
    colorFieldMetadataItem: colorDeterminingField,
    formattedToRawLookup,
  });

  const series = effectiveQueryData?.barChartData?.series?.map(
    (seriesItem: BarChartSeries): BarChartSeriesWithColor => {
      return {
        key: seriesItem.key,
        label: seriesItem.label,
        color: getItemColor(seriesItem.key),
      };
    },
  );

  return {
    data: chartData,
    indexBy,
    keys,
    series: series ?? [],
    xAxisLabel: effectiveQueryData?.barChartData?.xAxisLabel ?? '',
    yAxisLabel: effectiveQueryData?.barChartData?.yAxisLabel ?? '',
    showDataLabels: configuration.displayDataLabel ?? false,
    showLegend: configuration.displayLegend ?? true,
    layout: effectiveQueryData?.barChartData?.layout,
    groupMode: getEffectiveGroupMode(
      configuration.groupMode,
      isDefined(configuration.secondaryAxisGroupByFieldMetadataId),
    ),
    hasTooManyGroups:
      effectiveQueryData?.barChartData?.hasTooManyGroups ?? false,
    colorMode,
    formattedToRawLookup,
    objectMetadataItem,
    loading: loading && !previousData,
    error,
  };
};
