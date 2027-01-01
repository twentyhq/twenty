import { useObjectMetadataItemById } from '@/object-metadata/hooks/useObjectMetadataItemById';
import { useDashboardWidgetRecordFilters } from '@/page-layout/dashboard-filters/hooks/useDashboardWidgetRecordFilters';
import { PageLayoutWidgetErrorDisplay } from '@/page-layout/widgets/components/PageLayoutWidgetErrorDisplay';
import { WidgetSkeletonLoader } from '@/page-layout/widgets/components/WidgetSkeletonLoader';
import { useGraphWidgetAggregateQuery } from '@/page-layout/widgets/graph/hooks/useGraphWidgetAggregateQuery';
import { assertGraphWidgetOfTypeOrThrow } from '@/page-layout/widgets/graph/utils/assertGraphWidgetOfTypeOrThrow';
import { useCurrentWidget } from '@/page-layout/widgets/hooks/useCurrentWidget';
import { lazy, Suspense } from 'react';
import { isDefined } from 'twenty-shared/utils';

const GraphWidgetAggregateChart = lazy(() =>
  import('@/page-layout/widgets/graph/graph-widget-aggregate-chart/components/GraphWidgetAggregateChart').then(
    (module) => ({
      default: module.GraphWidgetAggregateChart,
    }),
  ),
);

export const GraphWidgetAggregateChartRenderer = () => {
  const widget = useCurrentWidget();

  assertGraphWidgetOfTypeOrThrow(widget, 'AggregateChartConfiguration');

  const { objectMetadataItem } = useObjectMetadataItemById({
    objectId: widget.objectMetadataId,
  });

  const dashboardRecordFilters = useDashboardWidgetRecordFilters({
    widgetId: widget.id,
    objectMetadataId: objectMetadataItem.id,
  });

  const { value, loading, error } = useGraphWidgetAggregateQuery({
    objectMetadataItemId: widget.objectMetadataId,
    configuration: widget.configuration,
    dashboardRecordFilters,
  });

  if (loading) {
    return <WidgetSkeletonLoader />;
  }

  if (isDefined(error)) {
    return <PageLayoutWidgetErrorDisplay widgetId={widget.id} error={error} />;
  }

  return (
    <Suspense fallback={<WidgetSkeletonLoader />}>
      <GraphWidgetAggregateChart
        value={value ?? '-'}
        prefix={widget.configuration.prefix ?? undefined}
        suffix={widget.configuration.suffix ?? undefined}
      />
    </Suspense>
  );
};
