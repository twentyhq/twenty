import { dashboardDraftFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftFiltersComponentSelector';
import { type DashboardWidgetFilterValue } from '@/page-layout/dashboard-filters/types/DashboardWidgetFilterValue';
import { getDashboardWidgetFilterValues } from '@/page-layout/dashboard-filters/utils/getDashboardWidgetFilterValues';
import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { createAtomComponentFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentFamilySelector';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const dashboardDraftWidgetFilterValuesComponentFamilySelector =
  createAtomComponentFamilySelector<DashboardWidgetFilterValue[], string>({
    key: 'dashboardDraftWidgetFilterValuesComponentFamilySelector',
    componentInstanceContext: PageLayoutComponentInstanceContext,
    get:
      ({ instanceId, familyKey }) =>
      ({ get }) =>
        getDashboardWidgetFilterValues({
          filters: get(dashboardDraftFiltersComponentSelector, {
            instanceId,
          }),
          widgetId: familyKey,
        }),
    areEqual: isDeeplyEqual,
  });
