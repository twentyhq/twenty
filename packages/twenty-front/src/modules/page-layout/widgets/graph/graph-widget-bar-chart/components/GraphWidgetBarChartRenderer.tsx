import { useGraphChartCommonProps } from '@/page-layout/widgets/graph/hooks/useGraphChartCommonProps';
import { GraphWidgetChartContainer } from '@/page-layout/widgets/graph/components/GraphWidgetChartContainer';
import { assertGraphWidgetOfTypeOrThrow } from '@/page-layout/widgets/graph/utils/assertGraphWidgetOfTypeOrThrow';
import { getDisplayedAxisLabels } from '@/page-layout/widgets/graph/utils/getDisplayedAxisLabels';
import { pageLayoutDraggingWidgetIdComponentState } from '@/page-layout/states/pageLayoutDraggingWidgetIdComponentState';
import { pageLayoutResizingWidgetIdComponentState } from '@/page-layout/states/pageLayoutResizingWidgetIdComponentState';
import { useGraphBarChartWidgetData } from '@/page-layout/widgets/graph/graph-widget-bar-chart/hooks/useGraphBarChartWidgetData';
import { generateChartAggregateFilterKey } from '@/page-layout/widgets/graph/utils/generateChartAggregateFilterKey';
import { useCurrentWidget } from '@/page-layout/widgets/hooks/useCurrentWidget';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { lazy } from 'react';

const GraphWidgetBarChart = lazy(() =>
  import('@/page-layout/widgets/graph/graph-widget-bar-chart/components/GraphWidgetBarChart').then(
    (module) => ({
      default: module.GraphWidgetBarChart,
    }),
  ),
);

export const GraphWidgetBarChartRenderer = () => {
  const widget = useCurrentWidget();

  assertGraphWidgetOfTypeOrThrow(widget, 'BarChartConfiguration');

  const { configuration } = widget;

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
    configuration,
  });

  const { commonChartProps } = useGraphChartCommonProps({
    widgetId: widget.id,
    objectMetadataItem,
    configuration,
    formattedToRawLookup,
  });

  const pageLayoutDraggingWidgetId = useAtomComponentStateValue(
    pageLayoutDraggingWidgetIdComponentState,
  );
  const pageLayoutResizingWidgetId = useAtomComponentStateValue(
    pageLayoutResizingWidgetIdComponentState,
  );

  const displayedAxisLabels = getDisplayedAxisLabels({
    axisNameDisplay: configuration.axisNameDisplay,
    xAxisLabel,
    yAxisLabel,
  });

  const chartFilterKey = generateChartAggregateFilterKey(
    configuration.rangeMin,
    configuration.rangeMax,
    configuration.omitNullValues,
  );

  return (
    <GraphWidgetChartContainer
      widgetId={widget.id}
      loading={loading}
      error={error}
      hasTooManyGroups={hasTooManyGroups}
    >
      <GraphWidgetBarChart
        key={chartFilterKey}
        id={widget.id}
        isLegendInteractive={commonChartProps.isLegendInteractive}
        decimals={commonChartProps.decimals}
        displayType={commonChartProps.displayType}
        tooltipDisplayType="number"
        onCategoryClick={commonChartProps.onCategoryClick}
        xAxisLabel={displayedAxisLabels.xAxisLabel}
        yAxisLabel={displayedAxisLabels.yAxisLabel}
        data={data}
        series={series}
        indexBy={indexBy}
        keys={keys}
        showValues={showDataLabels}
        showLegend={showLegend}
        layout={layout}
        groupMode={groupMode}
        colorMode={colorMode}
        isWidgetMoving={
          pageLayoutDraggingWidgetId === widget.id ||
          pageLayoutResizingWidgetId === widget.id
        }
        axisDisplayType="shortNumber"
        rangeMin={configuration.rangeMin ?? undefined}
        rangeMax={configuration.rangeMax ?? undefined}
        omitNullValues={configuration.omitNullValues ?? false}
      />
    </GraphWidgetChartContainer>
  );
};
