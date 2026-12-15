import { dashboardDraftFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftFiltersComponentSelector';
import { type DashboardChartFilterValue } from '@/page-layout/dashboard-filters/types/DashboardChartFilterValue';
import { getDashboardChartFilterValues } from '@/page-layout/dashboard-filters/utils/getDashboardChartFilterValues';
import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { createAtomComponentFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentFamilySelector';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const dashboardDraftChartFilterValuesComponentFamilySelector =
  createAtomComponentFamilySelector<DashboardChartFilterValue[], string>({
    key: 'dashboardDraftChartFilterValuesComponentFamilySelector',
    componentInstanceContext: PageLayoutComponentInstanceContext,
    get:
      ({ instanceId, familyKey }) =>
      ({ get }) =>
        getDashboardChartFilterValues({
          filters: get(dashboardDraftFiltersComponentSelector, {
            instanceId,
          }),
          widgetId: familyKey,
        }),
    areEqual: isDeeplyEqual,
  });
