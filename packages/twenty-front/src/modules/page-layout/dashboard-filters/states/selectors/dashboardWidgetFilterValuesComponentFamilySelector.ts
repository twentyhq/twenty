import { dashboardViewerFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardViewerFiltersComponentSelector';
import { type DashboardWidgetFilterValue } from '@/page-layout/dashboard-filters/types/DashboardWidgetFilterValue';
import { getDashboardWidgetFilterValues } from '@/page-layout/dashboard-filters/utils/getDashboardWidgetFilterValues';
import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { createAtomComponentFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentFamilySelector';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const dashboardWidgetFilterValuesComponentFamilySelector =
  createAtomComponentFamilySelector<DashboardWidgetFilterValue[], string>({
    key: 'dashboardWidgetFilterValuesComponentFamilySelector',
    componentInstanceContext: PageLayoutComponentInstanceContext,
    get:
      ({ instanceId, familyKey }) =>
      ({ get }) =>
        getDashboardWidgetFilterValues({
          filters: get(dashboardViewerFiltersComponentSelector, { instanceId }),
          widgetId: familyKey,
        }),
    areEqual: isDeeplyEqual,
  });
