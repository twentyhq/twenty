import { PageLayoutWidgetErrorDisplay } from '@/page-layout/widgets/components/PageLayoutWidgetErrorDisplay';
import { WidgetSkeletonLoader } from '@/page-layout/widgets/components/WidgetSkeletonLoader';
import { GraphWidgetChartHasTooManyGroupsEffect } from '@/page-layout/widgets/graph/components/GraphWidgetChartHasTooManyGroupsEffect';
import { type ReactNode, Suspense } from 'react';
import { isDefined } from 'twenty-shared/utils';

type GraphWidgetChartContainerProps = {
  widgetId: string;
  loading: boolean;
  error: Error | undefined;
  hasTooManyGroups: boolean;
  children: ReactNode;
};

export const GraphWidgetChartContainer = ({
  widgetId,
  loading,
  error,
  hasTooManyGroups,
  children,
}: GraphWidgetChartContainerProps) => {
  if (loading) {
    return <WidgetSkeletonLoader />;
  }

  if (isDefined(error)) {
    return <PageLayoutWidgetErrorDisplay widgetId={widgetId} error={error} />;
  }

  return (
    <Suspense fallback={<WidgetSkeletonLoader />}>
      <GraphWidgetChartHasTooManyGroupsEffect
        hasTooManyGroups={hasTooManyGroups}
      />
      {children}
    </Suspense>
  );
};
