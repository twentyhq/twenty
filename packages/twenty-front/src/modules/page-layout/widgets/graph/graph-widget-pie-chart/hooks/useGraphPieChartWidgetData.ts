import { useGraphChartQueryInput } from '@/page-layout/widgets/graph/hooks/useGraphChartQueryInput';
import { getGraphChartColors } from '@/page-layout/widgets/graph/utils/getGraphChartColors';
import { type PieChartDataItemWithColor } from '@/page-layout/widgets/graph/graph-widget-pie-chart/types/PieChartDataItem';
import { useQuery } from '@apollo/client/react';
import {
  PieChartDataDocument,
  type PieChartConfiguration,
  type PieChartDataItem,
} from '~/generated-metadata/graphql';

type UseGraphPieChartWidgetDataProps = {
  widgetId: string;
  objectMetadataItemId: string;
  configuration: PieChartConfiguration;
};

export const useGraphPieChartWidgetData = ({
  widgetId,
  objectMetadataItemId,
  configuration,
}: UseGraphPieChartWidgetDataProps) => {
  const { objectMetadataItem, input } = useGraphChartQueryInput({
    widgetId,
    objectMetadataItemId,
    configuration,
  });

  const {
    data: queryData,
    loading,
    error,
  } = useQuery(PieChartDataDocument, {
    variables: { input },
  });

  const formattedToRawLookup = queryData?.pieChartData?.formattedToRawLookup
    ? new Map(Object.entries(queryData.pieChartData.formattedToRawLookup))
    : new Map();

  const groupByField = objectMetadataItem.fields.find(
    (field) => field.id === configuration.groupByFieldMetadataId,
  );

  const { colorMode, getItemColor } = getGraphChartColors({
    color: configuration.color,
    colorFieldMetadataItem: groupByField,
    formattedToRawLookup,
  });

  const chartData = queryData?.pieChartData?.data?.map(
    (item: PieChartDataItem): PieChartDataItemWithColor => {
      return {
        key: item.key,
        value: item.value,
        color: getItemColor(item.key),
      };
    },
  );

  return {
    data: chartData ?? [],
    showLegend: configuration.displayLegend ?? true,
    showDataLabels: configuration.displayDataLabel ?? false,
    showCategoryLabels: configuration.displayCategoryLabel ?? false,
    showCenterMetric: configuration.showCenterMetric ?? true,
    hasTooManyGroups: queryData?.pieChartData?.hasTooManyGroups ?? false,
    colorMode,
    formattedToRawLookup,
    objectMetadataItem,
    loading,
    error,
  };
};
