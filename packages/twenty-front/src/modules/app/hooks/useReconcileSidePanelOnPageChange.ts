import { useStore } from 'jotai';
import { SidePanelPages } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { matchRecordPages } from '@/object-record/utils/matchRecordPages';
import { useRemovePageFromSidePanelHistory } from '@/side-panel/hooks/useRemovePageFromSidePanelHistory';
import { useCloseSidePanelMenu } from '@/side-panel/hooks/useCloseSidePanelMenu';
import {
  type SidePanelNavigationStackItem,
  sidePanelNavigationStackState,
} from '@/side-panel/states/sidePanelNavigationStackState';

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
    const previousPages = matchRecordPages(previousPathname);
    const pages = matchRecordPages(pathname);
    const stack = store.get(sidePanelNavigationStackState.atom);
    const currentPage = stack.at(-1);
    const isEditorTargetOpen = (item: SidePanelNavigationStackItem) => {
      if (item.page === SidePanelPages.CommandMenuEdit) {
        const pane = item.commandMenuEditPane ?? 'first';
        const previousPanePath =
          previousPages?.[pane]?.pathname ??
          (pane === 'first' ? previousPathname : undefined);
        const panePath =
          pages?.[pane]?.pathname ?? (pane === 'first' ? pathname : undefined);

        return isDefined(previousPanePath) && previousPanePath === panePath;
      }

      const target = item.pageLayoutSidePanelTarget?.targetRecordIdentifier;

      return (
        isDefined(target) &&
        isDefined(pages) &&
        Object.values(pages).some(
          (page) =>
            page?.type === 'record' &&
            page.objectRecordId === target.id &&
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
