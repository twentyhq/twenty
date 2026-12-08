import { useDashboardChartConfiguration } from '@/page-layout/dashboard-filters/hooks/useDashboardChartConfiguration';
import { useDashboardChartFilterInput } from '@/page-layout/dashboard-filters/hooks/useDashboardChartFilterInput';
import { useObjectMetadataItemById } from '@/object-metadata/hooks/useObjectMetadataItemById';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type PieChartDataItemWithColor } from '@/page-layout/widgets/graph/graph-widget-pie-chart/types/PieChartDataItem';
import { type GraphColorMode } from '@/page-layout/widgets/graph/types/GraphColorMode';
import { type RawDimensionValue } from '@/page-layout/widgets/graph/types/RawDimensionValue';
import { determineChartItemColor } from '@/page-layout/widgets/graph/utils/determineChartItemColor';
import { determineGraphColorMode } from '@/page-layout/widgets/graph/utils/determineGraphColorMode';
import { extractPieChartDataConfiguration } from '@/page-layout/widgets/graph/utils/extractPieChartDataConfiguration';
import { parseGraphColor } from '@/page-layout/widgets/graph/utils/parseGraphColor';
import { useQuery } from '@apollo/client/react';
import { isString } from '@sniptt/guards';
import { useMemo } from 'react';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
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

type UseGraphPieChartWidgetDataResult = {
  chartConfiguration: PieChartConfiguration;
  data: PieChartDataItemWithColor[];
  showLegend: boolean;
  loading: boolean;
  error?: Error;
  hasTooManyGroups: boolean;
  objectMetadataItem: EnrichedObjectMetadataItem;
  formattedToRawLookup: Map<string, RawDimensionValue>;
  colorMode: GraphColorMode;
  showDataLabels: boolean;
  showCenterMetric: boolean;
  filteredCenterMetric?: string | null;
};

export const useGraphPieChartWidgetData = ({
  widgetId,
  objectMetadataItemId,
  configuration,
}: UseGraphPieChartWidgetDataProps): UseGraphPieChartWidgetDataResult => {
  const { objectMetadataItem } = useObjectMetadataItemById({
    objectId: objectMetadataItemId,
  });

  const dashboardChartFilterInput = useDashboardChartFilterInput(widgetId);

  const chartConfiguration = useDashboardChartConfiguration({
    widgetId,
    fieldMetadataItems: objectMetadataItem.fields,
    configuration,
  });

  const dataConfiguration = useMemo(
    () => extractPieChartDataConfiguration(chartConfiguration),
    [chartConfiguration],
  );

  const {
    data: queryData,
    loading,
    error,
  } = useQuery(PieChartDataDocument, {
    variables: {
      input: {
        objectMetadataId: objectMetadataItemId,
        ...dashboardChartFilterInput,
        configuration: dataConfiguration,
      },
    },
  });

  const formattedToRawLookup = queryData?.pieChartData?.formattedToRawLookup
    ? new Map(Object.entries(queryData.pieChartData.formattedToRawLookup))
    : new Map();

  const groupByField = objectMetadataItem?.fields?.find(
    (field: { id: string }) =>
      field.id === configuration.groupByFieldMetadataId,
  );

  const selectFieldOptions =
    isDefined(groupByField) &&
    (groupByField.type === FieldMetadataType.SELECT ||
      groupByField.type === FieldMetadataType.MULTI_SELECT)
      ? groupByField.options
      : null;

  const configurationColor = parseGraphColor(configuration.color);

  const colorMode = determineGraphColorMode({
    configurationColor,
    selectFieldOptions,
  });

  const chartData = queryData?.pieChartData?.data?.map(
    (item: PieChartDataItem): PieChartDataItemWithColor => {
      const rawValue = formattedToRawLookup.get(item.key);

      const itemColor = determineChartItemColor({
        configurationColor,
        selectOptions: selectFieldOptions,
        rawValue: isString(rawValue) ? rawValue : undefined,
      });

      return {
        key: item.key,
        value: item.value,
        color: itemColor,
      };
    },
  );

  return {
    chartConfiguration,
    data: chartData ?? [],
    showLegend: configuration.displayLegend ?? true,
    showDataLabels: configuration.displayDataLabel ?? false,
    showCenterMetric: configuration.showCenterMetric ?? true,
    filteredCenterMetric: isDefined(dashboardChartFilterInput)
      ? (queryData?.pieChartData?.centerMetricRawValue ?? null)
      : undefined,
    hasTooManyGroups: queryData?.pieChartData?.hasTooManyGroups ?? false,
    colorMode,
    formattedToRawLookup,
    objectMetadataItem,
    loading,
    error,
  };
};
