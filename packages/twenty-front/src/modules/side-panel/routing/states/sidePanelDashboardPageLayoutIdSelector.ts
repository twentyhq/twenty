import {
  SidePanelPages,
  StandardObjectNameSingular,
} from 'twenty-shared/types';

import { parseSplitViewPageFromPanePathname } from '@/app/routing/split-view/utils/parseSplitViewPageFromPanePathname';
import { dashboardPageLayoutIdFamilySelector } from '@/page-layout/states/selectors/dashboardPageLayoutIdFamilySelector';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const sidePanelDashboardPageLayoutIdSelector = createAtomSelector<
  string | null
>({
  key: 'sidePanelDashboardPageLayoutIdSelector',
  get: ({ get }) => {
    if (!get(isSidePanelOpenedState)) {
      return null;
    }

    const page = get(sidePanelNavigationStackState).at(-1);
    const editorTarget = page?.pageLayoutSidePanelTarget;
    if (
      editorTarget?.targetRecordIdentifier.targetObjectNameSingular ===
      StandardObjectNameSingular.Dashboard
    ) {
      return editorTarget.pageLayoutId;
    }

    if (page?.page !== SidePanelPages.RoutedPage) {
      return null;
    }

    const record = parseSplitViewPageFromPanePathname(
      page.routedLocation.pathname,
    );

    if (
      record?.type !== 'record' ||
      record.objectNameSingular !== StandardObjectNameSingular.Dashboard
    ) {
      return null;
    }

    return get(dashboardPageLayoutIdFamilySelector, record.objectRecordId);
  },
});
