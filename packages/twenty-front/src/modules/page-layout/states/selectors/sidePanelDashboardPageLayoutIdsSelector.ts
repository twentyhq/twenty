import {
  SidePanelPages,
  StandardObjectNameSingular,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { matchRecordPagePath } from '@/object-record/utils/matchRecordPagePath';
import { dashboardPageLayoutIdFamilySelector } from '@/page-layout/states/selectors/dashboardPageLayoutIdFamilySelector';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { getWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/hooks/useWorkspaceSurfaceScopedComponentInstanceId';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const sidePanelDashboardPageLayoutIdsSelector = createAtomSelector<
  string[]
>({
  key: 'sidePanelDashboardPageLayoutIdsSelector',
  get: ({ get }) => {
    if (!get(isSidePanelOpenedState)) {
      return [];
    }

    const page = get(sidePanelNavigationStackState).at(-1);
    const editorTarget = page?.pageLayoutSidePanelTarget;
    if (
      editorTarget?.targetRecordIdentifier.targetObjectNameSingular ===
      StandardObjectNameSingular.Dashboard
    ) {
      const dashboardLayoutId = get(
        dashboardPageLayoutIdFamilySelector,
        editorTarget.targetRecordIdentifier.id,
      );
      return [editorTarget.pageLayoutId, dashboardLayoutId].filter(isDefined);
    }

    if (page?.page !== SidePanelPages.RoutedPage) {
      return [];
    }

    const record = matchRecordPagePath(page.routedLocation.pathname);

    if (
      record?.type !== 'record' ||
      record.objectNameSingular !== StandardObjectNameSingular.Dashboard
    ) {
      return [];
    }

    const dashboardLayoutId = get(
      dashboardPageLayoutIdFamilySelector,
      record.objectRecordId,
    );

    if (!isDefined(dashboardLayoutId)) {
      return [];
    }

    const scopedLayoutId = getWorkspaceSurfaceScopedComponentInstanceId({
      componentInstanceId: dashboardLayoutId,
      surfaceType: 'side-panel',
      surfaceInstanceId: page.pageId,
    });

    return [dashboardLayoutId, scopedLayoutId];
  },
  areEqual: isDeeplyEqual,
});
