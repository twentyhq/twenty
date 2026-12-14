import { useDashboardChartConfiguration } from '@/page-layout/dashboard-filters/hooks/useDashboardChartConfiguration';
import { useDashboardChartFilterInput } from '@/page-layout/dashboard-filters/hooks/useDashboardChartFilterInput';
import { useObjectMetadataItemById } from '@/object-metadata/hooks/useObjectMetadataItemById';
import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { type BarChartSeriesWithColor } from '@/page-layout/widgets/graph/graph-widget-bar-chart/types/BarChartSeries';
import { getEffectiveGroupMode } from '@/page-layout/widgets/graph/graph-widget-bar-chart/utils/getEffectiveGroupMode';
import { type BarChartDatum } from '@/page-layout/widgets/graph/graph-widget-bar-chart/types/BarChartDatum';
import { type GraphColorMode } from '@/page-layout/widgets/graph/types/GraphColorMode';
import { type RawDimensionValue } from '@/page-layout/widgets/graph/types/RawDimensionValue';
import { determineChartItemColor } from '@/page-layout/widgets/graph/utils/determineChartItemColor';
import { determineGraphColorMode } from '@/page-layout/widgets/graph/utils/determineGraphColorMode';
import { extractBarChartDataConfiguration } from '@/page-layout/widgets/graph/utils/extractBarChartDataConfiguration';
import { parseGraphColor } from '@/page-layout/widgets/graph/utils/parseGraphColor';
import { useQuery } from '@apollo/client/react';
import { useDashboardWidgetQueryContext } from '@/page-layout/widgets/hooks/useDashboardWidgetQueryContext';
import { isString } from '@sniptt/guards';
import { useMemo } from 'react';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import {
  BarChartDataDocument,
  type BarChartConfiguration,
  type BarChartLayout,
  type BarChartSeries,
} from '~/generated-metadata/graphql';

type UseGraphBarChartWidgetDataProps = {
  widgetId: string;
  objectMetadataItemId: string;
  configuration: BarChartConfiguration;
};

type UseGraphBarChartWidgetDataResult = {
  data: BarChartDatum[];
  indexBy: string;
  keys: string[];
  series: BarChartSeriesWithColor[];
  xAxisLabel: string;
  yAxisLabel: string;
  showDataLabels: boolean;
  showLegend: boolean;
  layout?: BarChartLayout;
  groupMode: 'grouped' | 'stacked' | undefined;
  loading: boolean;
  isRefetching: boolean;
  error?: Error;
  hasTooManyGroups: boolean;
  formattedToRawLookup: Map<string, RawDimensionValue>;
  colorMode: GraphColorMode;
  objectMetadataItem: ReturnType<
    typeof useObjectMetadataItemById
  >['objectMetadataItem'];
};

export const useGraphBarChartWidgetData = ({
  widgetId,
  objectMetadataItemId,
  configuration,
}: UseGraphBarChartWidgetDataProps): UseGraphBarChartWidgetDataResult => {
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

  const dataConfiguration = extractBarChartDataConfiguration(
    dashboardChartConfiguration,
  );

  const {
    data: queryData,
    previousData,
    loading,
    error,
  } = useQuery(BarChartDataDocument, {
    context: dashboardWidgetQueryContext,
    variables: {
      input: {
        objectMetadataId: objectMetadataItemId,
        ...dashboardChartFilterInput,
        configuration: dataConfiguration,
      },
    },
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

  const colorDeterminingField = objectMetadataItem?.fields?.find(
    (field: { id: string }) => field.id === colorDeterminingFieldId,
  );

  const selectFieldOptions = useMemo((): FieldMetadataItemOption[] | null => {
    if (!isDefined(colorDeterminingField)) {
      return null;
    }

    const isSelectField =
      colorDeterminingField.type === FieldMetadataType.SELECT ||
      colorDeterminingField.type === FieldMetadataType.MULTI_SELECT;

    if (!isSelectField || !isDefined(colorDeterminingField.options)) {
      return null;
    }

    return colorDeterminingField.options;
  }, [colorDeterminingField]);

  const configurationColor = parseGraphColor(configuration.color);

  const colorMode = determineGraphColorMode({
    configurationColor,
    selectFieldOptions,
  });

  const series = effectiveQueryData?.barChartData?.series?.map(
    (seriesItem: BarChartSeries): BarChartSeriesWithColor => {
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
    isRefetching: loading && !!previousData,
    error,
  };
};
