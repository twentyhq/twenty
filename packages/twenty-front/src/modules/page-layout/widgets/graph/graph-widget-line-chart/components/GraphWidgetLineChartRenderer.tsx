import { useGraphChartCommonProps } from '@/page-layout/widgets/graph/hooks/useGraphChartCommonProps';
import { GraphWidgetChartContainer } from '@/page-layout/widgets/graph/components/GraphWidgetChartContainer';
import { assertGraphWidgetOfTypeOrThrow } from '@/page-layout/widgets/graph/utils/assertGraphWidgetOfTypeOrThrow';
import { getDisplayedAxisLabels } from '@/page-layout/widgets/graph/utils/getDisplayedAxisLabels';
import { LINE_CHART_CONSTANTS } from '@/page-layout/widgets/graph/graph-widget-line-chart/constants/LineChartConstants';
import { useGraphLineChartWidgetData } from '@/page-layout/widgets/graph/graph-widget-line-chart/hooks/useGraphLineChartWidgetData';
import { generateChartAggregateFilterKey } from '@/page-layout/widgets/graph/utils/generateChartAggregateFilterKey';
import { useCurrentWidget } from '@/page-layout/widgets/hooks/useCurrentWidget';
import { lazy } from 'react';
import { isDefined } from 'twenty-shared/utils';

const GraphWidgetLineChart = lazy(() =>
  import('@/page-layout/widgets/graph/graph-widget-line-chart/components/GraphWidgetLineChart').then(
    (module) => ({
      default: module.GraphWidgetLineChart,
    }),
  ),
);

export const GraphWidgetLineChartRenderer = () => {
  const widget = useCurrentWidget();

  assertGraphWidgetOfTypeOrThrow(widget, 'LineChartConfiguration');

  const { configuration } = widget;

  const {
    series,
    xAxisLabel,
    yAxisLabel,
    showDataLabels,
    showLegend,
    hasTooManyGroups,
    loading,
    error,
    formattedToRawLookup,
    colorMode,
    objectMetadataItem,
  } = useGraphLineChartWidgetData({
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

  const hasGroupByOnSecondaryAxis = isDefined(
    configuration.secondaryAxisGroupByFieldMetadataId,
  );

  const groupMode =
    hasGroupByOnSecondaryAxis &&
    (configuration.isStacked ?? LINE_CHART_CONSTANTS.IS_STACKED_DEFAULT)
      ? 'stacked'
      : undefined;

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
      <GraphWidgetLineChart
        key={chartFilterKey}
        id={widget.id}
        isLegendInteractive={commonChartProps.isLegendInteractive}
        decimals={commonChartProps.decimals}
        displayType={commonChartProps.displayType}
        tooltipDisplayType="number"
        onCategoryClick={commonChartProps.onCategoryClick}
        xAxisLabel={displayedAxisLabels.xAxisLabel}
        yAxisLabel={displayedAxisLabels.yAxisLabel}
        data={series}
        enablePointLabel={showDataLabels}
        showLegend={showLegend}
        rangeMin={configuration.rangeMin ?? undefined}
        rangeMax={configuration.rangeMax ?? undefined}
        omitNullValues={configuration.omitNullValues ?? false}
        groupMode={groupMode}
        colorMode={colorMode}
        axisDisplayType="shortNumber"
      />
    </GraphWidgetChartContainer>
  );
};
