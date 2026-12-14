import { useDashboardChartConfiguration } from '@/page-layout/dashboard-filters/hooks/useDashboardChartConfiguration';
import { useDashboardChartFilterInput } from '@/page-layout/dashboard-filters/hooks/useDashboardChartFilterInput';
import { useObjectMetadataItemById } from '@/object-metadata/hooks/useObjectMetadataItemById';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type LineChartSeriesWithColor } from '@/page-layout/widgets/graph/graph-widget-line-chart/types/LineChartSeriesWithColor';
import { type GraphColorMode } from '@/page-layout/widgets/graph/types/GraphColorMode';
import { type RawDimensionValue } from '@/page-layout/widgets/graph/types/RawDimensionValue';
import { determineChartItemColor } from '@/page-layout/widgets/graph/utils/determineChartItemColor';
import { determineGraphColorMode } from '@/page-layout/widgets/graph/utils/determineGraphColorMode';
import { extractLineChartDataConfiguration } from '@/page-layout/widgets/graph/utils/extractLineChartDataConfiguration';
import { parseGraphColor } from '@/page-layout/widgets/graph/utils/parseGraphColor';
import { useQuery } from '@apollo/client/react';
import { useDashboardWidgetQueryContext } from '@/page-layout/widgets/hooks/useDashboardWidgetQueryContext';
import { isString } from '@sniptt/guards';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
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

type UseGraphLineChartWidgetDataResult = {
  series: LineChartSeriesWithColor[];
  showDataLabels: boolean;
  showLegend: boolean;
  hasTooManyGroups: boolean;
  formattedToRawLookup: Map<string, RawDimensionValue>;
  colorMode: GraphColorMode;
  xAxisLabel: string;
  yAxisLabel: string;
  loading: boolean;
  error?: Error;
  objectMetadataItem: EnrichedObjectMetadataItem;
};

export const useGraphLineChartWidgetData = ({
  widgetId,
  objectMetadataItemId,
  configuration,
}: UseGraphLineChartWidgetDataProps): UseGraphLineChartWidgetDataResult => {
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

  const dataConfiguration = extractLineChartDataConfiguration(
    dashboardChartConfiguration,
  );

  const {
    data: queryData,
    loading,
    error,
  } = useQuery(LineChartDataDocument, {
    context: dashboardWidgetQueryContext,
    variables: {
      input: {
        objectMetadataId: objectMetadataItemId,
        ...dashboardChartFilterInput,
        configuration: dataConfiguration,
      },
    },
  });

  const formattedToRawLookup = queryData?.lineChartData?.formattedToRawLookup
    ? new Map(Object.entries(queryData.lineChartData.formattedToRawLookup))
    : new Map();

  const secondaryAxisField = objectMetadataItem?.fields?.find(
    (field: { id: string }) =>
      field.id === configuration.secondaryAxisGroupByFieldMetadataId,
  );

  const selectFieldOptions =
    isDefined(secondaryAxisField) &&
    (secondaryAxisField.type === FieldMetadataType.SELECT ||
      secondaryAxisField.type === FieldMetadataType.MULTI_SELECT)
      ? secondaryAxisField.options
      : null;

  const configurationColor = parseGraphColor(configuration.color);

  const colorMode = determineGraphColorMode({
    configurationColor,
    selectFieldOptions,
  });

  const series = queryData?.lineChartData?.series?.map(
    (seriesItem: LineChartSeries): LineChartSeriesWithColor => {
      const rawValue = formattedToRawLookup.get(seriesItem.key);

      const itemColor = determineChartItemColor({
        configurationColor,
        selectOptions: selectFieldOptions,
        rawValue: isString(rawValue) ? rawValue : undefined,
      });

      return {
        key: seriesItem.key,
        label: seriesItem.label,
        color: itemColor,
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
