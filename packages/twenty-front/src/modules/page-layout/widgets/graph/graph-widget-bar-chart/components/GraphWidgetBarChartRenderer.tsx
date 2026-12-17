import { fieldMetadataItemByIdMapSelector } from '@/object-metadata/states/fieldMetadataItemByIdMapSelector';
import { useDashboardWidgetRecordFilters } from '@/page-layout/dashboard-filters/hooks/useDashboardWidgetRecordFilters';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { pageLayoutDraggingWidgetIdComponentState } from '@/page-layout/states/pageLayoutDraggingWidgetIdComponentState';
import { pageLayoutResizingWidgetIdComponentState } from '@/page-layout/states/pageLayoutResizingWidgetIdComponentState';
import { PageLayoutWidgetErrorDisplay } from '@/page-layout/widgets/components/PageLayoutWidgetErrorDisplay';
import { WidgetSkeletonLoader } from '@/page-layout/widgets/components/WidgetSkeletonLoader';
import { GraphWidgetChartHasTooManyGroupsEffect } from '@/page-layout/widgets/graph/components/GraphWidgetChartHasTooManyGroupsEffect';
import { useGraphBarChartWidgetData } from '@/page-layout/widgets/graph/graph-widget-bar-chart/hooks/useGraphBarChartWidgetData';
import { assertBarChartWidgetOrThrow } from '@/page-layout/widgets/graph/utils/assertBarChartWidget';
import { buildChartDrilldownQueryParams } from '@/page-layout/widgets/graph/utils/buildChartDrilldownQueryParams';
import { generateChartAggregateFilterKey } from '@/page-layout/widgets/graph/utils/generateChartAggregateFilterKey';
import { getChartValueFormatOptions } from '@/page-layout/widgets/graph/utils/getChartValueFormatOptions';
import { isFilteredViewRedirectionSupported } from '@/page-layout/widgets/graph/utils/isFilteredViewRedirectionSupported';
import { useCurrentWidget } from '@/page-layout/widgets/hooks/useCurrentWidget';
import { useUserFirstDayOfTheWeek } from '@/ui/input/components/internal/date/hooks/useUserFirstDayOfTheWeek';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { indexViewIdFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/indexViewIdFromObjectMetadataItemFamilySelector';
import { lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';
import { AxisNameDisplay } from '~/generated-metadata/graphql';

const GraphWidgetBarChart = lazy(() =>
  import('@/page-layout/widgets/graph/graph-widget-bar-chart/components/GraphWidgetBarChart').then(
    (module) => ({
      default: module.GraphWidgetBarChart,
    }),
  ),
);

export const GraphWidgetBarChartRenderer = () => {
  const widget = useCurrentWidget();

  assertBarChartWidgetOrThrow(widget);

  const { userTimezone } = useUserTimezone();
  const fieldMetadataItemByIdMap = useAtomStateValue(
    fieldMetadataItemByIdMapSelector,
  );
  const { userFirstDayOfTheWeek } = useUserFirstDayOfTheWeek();

  const {
    data,
    indexBy,
    keys,
    series,
    xAxisLabel,
    yAxisLabel,
    showDataLabels,
    showLegend,
    layout,
    groupMode,
    loading,
    error,
    hasTooManyGroups,
    formattedToRawLookup,
    colorMode,
    objectMetadataItem,
  } = useGraphBarChartWidgetData({
    widgetId: widget.id,
    objectMetadataItemId: widget.objectMetadataId,
    configuration: widget.configuration,
  });

  const dashboardRecordFilters = useDashboardWidgetRecordFilters({
    widgetId: widget.id,
    fieldMetadataItems: objectMetadataItem.fields,
  });

  const navigate = useNavigate();
  const configuration = widget.configuration;
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const pageLayoutDraggingWidgetId = useAtomComponentStateValue(
    pageLayoutDraggingWidgetIdComponentState,
  );
  const pageLayoutResizingWidgetId = useAtomComponentStateValue(
    pageLayoutResizingWidgetIdComponentState,
  );

  const chartValueFormatOptions = getChartValueFormatOptions({
    aggregateOperation: configuration.aggregateOperation,
    aggregateFieldMetadataId: configuration.aggregateFieldMetadataId,
    fieldMetadataItems: objectMetadataItem.fields,
    numberFormat: configuration.numberFormat,
  });

  const axisNameDisplay = configuration.axisNameDisplay;

  const showXLabel =
    axisNameDisplay === AxisNameDisplay.X ||
    axisNameDisplay === AxisNameDisplay.BOTH;

  const showYLabel =
    axisNameDisplay === AxisNameDisplay.Y ||
    axisNameDisplay === AxisNameDisplay.BOTH;

  const xAxisLabelToDisplay = showXLabel ? xAxisLabel : undefined;
  const yAxisLabelToDisplay = showYLabel ? yAxisLabel : undefined;

  const chartFilterKey = generateChartAggregateFilterKey(
    configuration.rangeMin,
    configuration.rangeMax,
    configuration.omitNullValues,
  );

  const indexViewId = useAtomFamilySelectorValue(
    indexViewIdFromObjectMetadataItemFamilySelector,
    { objectMetadataItemId: objectMetadataItem.id },
  );

  const primaryGroupByField = objectMetadataItem.fields.find(
    (field: { id: string }) =>
      field.id === configuration.primaryAxisGroupByFieldMetadataId,
  );
  const canRedirectToFilteredView =
    isFilteredViewRedirectionSupported(primaryGroupByField);

  const handleCategoryClick = (category: string) => {
    const rawValue = formattedToRawLookup.get(category) ?? null;

    const queryParams = buildChartDrilldownQueryParams({
      objectMetadataItem,
      fieldMetadataItemByIdMap,
      configuration,
      dashboardRecordFilters,
      clickedData: {
        primaryBucketRawValue: rawValue,
      },
      viewId: indexViewId,
      timezone: userTimezone,
      firstDayOfTheWeek: userFirstDayOfTheWeek,
    });

    const url = getAppPath(
      AppPath.RecordIndexPage,
      { objectNamePlural: objectMetadataItem.namePlural },
      Object.fromEntries(queryParams),
    );

    navigate(url);
  };

  if (loading) {
    return <WidgetSkeletonLoader />;
  }

  if (isDefined(error)) {
    return <PageLayoutWidgetErrorDisplay widgetId={widget.id} error={error} />;
  }

  return (
    <Suspense fallback={<WidgetSkeletonLoader />}>
      <GraphWidgetChartHasTooManyGroupsEffect
        hasTooManyGroups={hasTooManyGroups}
      />
      <GraphWidgetBarChart
        key={chartFilterKey}
        data={data}
        series={series}
        indexBy={indexBy}
        keys={keys}
        xAxisLabel={xAxisLabelToDisplay}
        yAxisLabel={yAxisLabelToDisplay}
        showValues={showDataLabels}
        showLegend={showLegend}
        isLegendInteractive={!isPageLayoutInEditMode}
        layout={layout}
        groupMode={groupMode}
        colorMode={colorMode}
        id={widget.id}
        isWidgetMoving={
          pageLayoutDraggingWidgetId === widget.id ||
          pageLayoutResizingWidgetId === widget.id
        }
        decimals={chartValueFormatOptions.decimals}
        displayType={chartValueFormatOptions.displayType}
        axisDisplayType="shortNumber"
        tooltipDisplayType="number"
        rangeMin={configuration.rangeMin ?? undefined}
        rangeMax={configuration.rangeMax ?? undefined}
        omitNullValues={configuration.omitNullValues ?? false}
        onCategoryClick={
          isPageLayoutInEditMode || !canRedirectToFilteredView
            ? undefined
            : handleCategoryClick
        }
      />
    </Suspense>
  );
};
