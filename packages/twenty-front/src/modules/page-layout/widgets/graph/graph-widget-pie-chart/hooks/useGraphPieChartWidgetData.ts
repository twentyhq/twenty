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
import { useDashboardWidgetQueryContext } from '@/page-layout/widgets/hooks/useDashboardWidgetQueryContext';
import { isString } from '@sniptt/guards';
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
  data: PieChartDataItemWithColor[];
  showLegend: boolean;
  loading: boolean;
  error?: Error;
  hasTooManyGroups: boolean;
  objectMetadataItem: EnrichedObjectMetadataItem;
  formattedToRawLookup: Map<string, RawDimensionValue>;
  colorMode: GraphColorMode;
  showDataLabels: boolean;
  showCategoryLabels: boolean;
  showCenterMetric: boolean;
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
  const dashboardWidgetQueryContext = useDashboardWidgetQueryContext('chart');

  const dashboardChartConfiguration = useDashboardChartConfiguration({
    widgetId,
    fieldMetadataItems: objectMetadataItem.fields,
    configuration,
  });

  const dataConfiguration = extractPieChartDataConfiguration(
    dashboardChartConfiguration,
  );

  const {
    data: queryData,
    loading,
    error,
  } = useQuery(PieChartDataDocument, {
    context: dashboardWidgetQueryContext,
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
