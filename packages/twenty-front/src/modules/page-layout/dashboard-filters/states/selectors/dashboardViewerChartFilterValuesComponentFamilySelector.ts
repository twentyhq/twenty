import { dashboardViewerDateFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardViewerDateFiltersComponentSelector';
import { type DashboardChartFilterValue } from '@/page-layout/dashboard-filters/types/DashboardChartFilterValue';
import { getDashboardChartFilterValues } from '@/page-layout/dashboard-filters/utils/getDashboardChartFilterValues';
import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { createAtomComponentFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentFamilySelector';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const dashboardViewerChartFilterValuesComponentFamilySelector =
  createAtomComponentFamilySelector<DashboardChartFilterValue[], string>({
    key: 'dashboardViewerChartFilterValuesComponentFamilySelector',
    componentInstanceContext: PageLayoutComponentInstanceContext,
    get:
      ({ instanceId, familyKey }) =>
      ({ get }) =>
        getDashboardChartFilterValues({
          dateFilters: get(dashboardViewerDateFiltersComponentSelector, {
            instanceId,
          }),
          widgetId: familyKey,
        }),
    areEqual: isDeeplyEqual,
  });
