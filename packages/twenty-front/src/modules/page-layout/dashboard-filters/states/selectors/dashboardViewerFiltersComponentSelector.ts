import { dashboardFilterOverridesFamilyState } from '@/page-layout/dashboard-filters/states/dashboardFilterOverridesFamilyState';
import { applyDashboardFilterOverrides } from '@/page-layout/dashboard-filters/utils/applyDashboardFilterOverrides';
import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { createAtomComponentSelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentSelector';
import { isDefined } from 'twenty-shared/utils';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const dashboardViewerFiltersComponentSelector =
  createAtomComponentSelector<PageLayoutFilter[]>({
    key: 'dashboardViewerFiltersComponentSelector',
    componentInstanceContext: PageLayoutComponentInstanceContext,
    get:
      ({ instanceId }) =>
      ({ get }) => {
        const pageLayout = get(pageLayoutPersistedComponentState, {
          instanceId,
        });

        if (!isDefined(pageLayout)) {
          return [];
        }

        return applyDashboardFilterOverrides({
          filters: pageLayout.filters ?? [],
          overrides: get(dashboardFilterOverridesFamilyState, pageLayout.id),
        });
      },
    areEqual: isDeeplyEqual,
  });
