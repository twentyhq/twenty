import { useGraphChartCommonProps } from '@/page-layout/widgets/graph/hooks/useGraphChartCommonProps';
import { GraphWidgetChartContainer } from '@/page-layout/widgets/graph/components/GraphWidgetChartContainer';
import { assertGraphWidgetOfTypeOrThrow } from '@/page-layout/widgets/graph/utils/assertGraphWidgetOfTypeOrThrow';
import { useGraphPieChartWidgetData } from '@/page-layout/widgets/graph/graph-widget-pie-chart/hooks/useGraphPieChartWidgetData';
import { useCurrentWidget } from '@/page-layout/widgets/hooks/useCurrentWidget';
import { lazy } from 'react';

const GraphWidgetPieChart = lazy(() =>
  import('@/page-layout/widgets/graph/graph-widget-pie-chart/components/GraphWidgetPieChart').then(
    (module) => ({
      default: module.GraphWidgetPieChart,
    }),
  ),
);

export const GraphWidgetPieChartRenderer = () => {
  const widget = useCurrentWidget();

  assertGraphWidgetOfTypeOrThrow(widget, 'PieChartConfiguration');

  const { configuration } = widget;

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
    configuration,
  });

  const { commonChartProps, dashboardRecordFilters } = useGraphChartCommonProps(
    {
      widgetId: widget.id,
      objectMetadataItem,
      configuration,
      formattedToRawLookup,
    },
  );

  return (
    <GraphWidgetChartContainer
      widgetId={widget.id}
      loading={loading}
      error={error}
      hasTooManyGroups={hasTooManyGroups}
    >
      <GraphWidgetPieChart
        id={widget.id}
        isLegendInteractive={commonChartProps.isLegendInteractive}
        decimals={commonChartProps.decimals}
        displayType={commonChartProps.displayType}
        tooltipDisplayType="number"
        onCategoryClick={commonChartProps.onCategoryClick}
        data={data}
        objectMetadataItemId={widget.objectMetadataId}
        configuration={configuration}
        showLegend={showLegend}
        colorMode={colorMode}
        showDataLabels={showDataLabels}
        showCategoryLabels={showCategoryLabels}
        showCenterMetric={showCenterMetric}
        dashboardRecordFilters={dashboardRecordFilters}
      />
    </GraphWidgetChartContainer>
  );
};
