import { fieldMetadataItemByIdMapSelector } from '@/object-metadata/states/fieldMetadataItemByIdMapSelector';
import { useDashboardWidgetRecordFilters } from '@/page-layout/dashboard-filters/hooks/useDashboardWidgetRecordFilters';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { PageLayoutWidgetErrorDisplay } from '@/page-layout/widgets/components/PageLayoutWidgetErrorDisplay';
import { WidgetSkeletonLoader } from '@/page-layout/widgets/components/WidgetSkeletonLoader';
import { GraphWidgetChartHasTooManyGroupsEffect } from '@/page-layout/widgets/graph/components/GraphWidgetChartHasTooManyGroupsEffect';
import { useGraphPieChartWidgetData } from '@/page-layout/widgets/graph/graph-widget-pie-chart/hooks/useGraphPieChartWidgetData';
import { assertPieChartWidgetOrThrow } from '@/page-layout/widgets/graph/utils/assertPieChartWidget';
import { buildChartDrilldownQueryParams } from '@/page-layout/widgets/graph/utils/buildChartDrilldownQueryParams';
import { getChartValueFormatOptions } from '@/page-layout/widgets/graph/utils/getChartValueFormatOptions';
import { isFilteredViewRedirectionSupported } from '@/page-layout/widgets/graph/utils/isFilteredViewRedirectionSupported';
import { useCurrentWidget } from '@/page-layout/widgets/hooks/useCurrentWidget';
import { useUserFirstDayOfTheWeek } from '@/ui/input/components/internal/date/hooks/useUserFirstDayOfTheWeek';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { indexViewIdFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/indexViewIdFromObjectMetadataItemFamilySelector';
import { lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

const GraphWidgetPieChart = lazy(() =>
  import('@/page-layout/widgets/graph/graph-widget-pie-chart/components/GraphWidgetPieChart').then(
    (module) => ({
      default: module.GraphWidgetPieChart,
    }),
  ),
);

export const GraphWidgetPieChartRenderer = () => {
  const widget = useCurrentWidget();

  assertPieChartWidgetOrThrow(widget);

  const { userTimezone } = useUserTimezone();
  const fieldMetadataItemByIdMap = useAtomStateValue(
    fieldMetadataItemByIdMapSelector,
  );

  const {
    data,
    loading,
    error,
    hasTooManyGroups,
    objectMetadataItem,
    showLegend,
    showDataLabels,
    showCategoryLabels,
    showCenterMetric,
    formattedToRawLookup,
    colorMode,
  } = useGraphPieChartWidgetData({
    widgetId: widget.id,
    objectMetadataItemId: widget.objectMetadataId,
    configuration: widget.configuration,
  });

  const dashboardRecordFilters = useDashboardWidgetRecordFilters({
    widgetId: widget.id,
    fieldMetadataItems: objectMetadataItem.fields,
  });

  const navigate = useNavigate();

  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const indexViewId = useAtomFamilySelectorValue(
    indexViewIdFromObjectMetadataItemFamilySelector,
    { objectMetadataItemId: objectMetadataItem.id },
  );

  const { userFirstDayOfTheWeek } = useUserFirstDayOfTheWeek();

  const chartValueFormatOptions = getChartValueFormatOptions({
    aggregateOperation: widget.configuration.aggregateOperation,
    aggregateFieldMetadataId: widget.configuration.aggregateFieldMetadataId,
    fieldMetadataItems: objectMetadataItem.fields,
    numberFormat: widget.configuration.numberFormat,
  });

  const groupByField = objectMetadataItem.fields.find(
    (field) => field.id === widget.configuration.groupByFieldMetadataId,
  );
  const canRedirectToFilteredView =
    isFilteredViewRedirectionSupported(groupByField);

  const handleCategoryClick = (category: string) => {
    const rawValue = formattedToRawLookup.get(category) ?? null;

    const drilldownQueryParams = buildChartDrilldownQueryParams({
      objectMetadataItem,
      fieldMetadataItemByIdMap,
      configuration: widget.configuration,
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
      {
        objectNamePlural: objectMetadataItem.namePlural,
      },
      Object.fromEntries(drilldownQueryParams),
    );

    return navigate(url);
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
      <GraphWidgetPieChart
        data={data}
        id={widget.id}
        objectMetadataItemId={widget.objectMetadataId}
        configuration={widget.configuration}
        showLegend={showLegend}
        isLegendInteractive={!isPageLayoutInEditMode}
        colorMode={colorMode}
        decimals={chartValueFormatOptions.decimals}
        displayType={chartValueFormatOptions.displayType}
        tooltipDisplayType="number"
        onCategoryClick={
          isPageLayoutInEditMode || !canRedirectToFilteredView
            ? undefined
            : handleCategoryClick
        }
        showDataLabels={showDataLabels}
        showCategoryLabels={showCategoryLabels}
        showCenterMetric={showCenterMetric}
        dashboardRecordFilters={dashboardRecordFilters}
      />
    </Suspense>
  );
};
