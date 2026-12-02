import { useStore } from 'jotai';
import { SidePanelPages } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { getRecordPageForPathname } from '@/app/utils/getRecordPageForPathname';
import { getSplitViewPanePathnames } from '@/object-record/record-split-view/utils/getSplitViewPanePathnames';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { useRemovePageFromSidePanelHistory } from '@/side-panel/hooks/useRemovePageFromSidePanelHistory';
import { useCloseSidePanelMenu } from '@/side-panel/hooks/useCloseSidePanelMenu';
import {
  type SidePanelNavigationStackItem,
  sidePanelNavigationStackState,
} from '@/side-panel/states/sidePanelNavigationStackState';

const getPanePathname = ({
  pathname,
  pane,
}: {
  pathname: string;
  pane: SplitViewPane;
}) => {
  const split = getSplitViewPanePathnames(pathname);

  return pane === 'first'
    ? (split?.firstPanePathname ?? pathname)
    : split?.secondPanePathname;
};

export const useReconcileSidePanelOnPageChange = () => {
  const store = useStore();
  const { removePageFromSidePanelHistory } =
    useRemovePageFromSidePanelHistory();
  const { closeSidePanelMenu } = useCloseSidePanelMenu();

  const reconcileSidePanelOnPageChange = ({
    previousPathname,
    pathname,
  }: {
    previousPathname: string;
    pathname: string;
  }) => {
    const recordPage = getRecordPageForPathname(pathname);
    const stack = store.get(sidePanelNavigationStackState.atom);
    const currentPage = stack.at(-1);
    const isEditorTargetOpen = (item: SidePanelNavigationStackItem) => {
      if (item.page === SidePanelPages.CommandMenuEdit) {
        const pane = item.commandMenuEditPane ?? 'first';
        const editedPathname = getPanePathname({
          pathname: previousPathname,
          pane,
        });

        return (
          isDefined(editedPathname) &&
          editedPathname === getPanePathname({ pathname, pane })
        );
      }

      const target = item.pageLayoutSidePanelTarget?.targetRecordIdentifier;

      return (
        isDefined(target) &&
        isDefined(recordPage) &&
        Object.values(recordPage.recordShowPages).some(
          (page) =>
            page?.objectRecordId === target.id &&
            page.objectNameSingular === target.targetObjectNameSingular,
        )
      );
    };

    const shouldKeepPanelOpen =
      isDefined(currentPage) &&
      (currentPage.page === SidePanelPages.AskAI ||
        currentPage.page === SidePanelPages.RoutedPage ||
        isEditorTargetOpen(currentPage));

    if (!shouldKeepPanelOpen) {
      closeSidePanelMenu();

      return;
    }

    for (const item of stack) {
      const isEditor =
        item.page === SidePanelPages.CommandMenuEdit ||
        isDefined(item.pageLayoutSidePanelTarget);
      if (isEditor && !isEditorTargetOpen(item)) {
        removePageFromSidePanelHistory(item.pageId);
      }
    }
  };

  return { reconcileSidePanelOnPageChange };
};
