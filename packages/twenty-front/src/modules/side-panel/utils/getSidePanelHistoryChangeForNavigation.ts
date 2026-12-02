import { SidePanelPages } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { parseSplitViewPagesFromWorkspacePathname } from '@/app/routing/split-view/utils/parseSplitViewPagesFromWorkspacePathname';
import { type SidePanelNavigationStackItem } from '@/side-panel/states/sidePanelNavigationStackState';

export const getSidePanelHistoryChangeForNavigation = ({
  stack,
  previousPathname,
  pathname,
}: {
  stack: SidePanelNavigationStackItem[];
  previousPathname: string;
  pathname: string;
}) => {
  const previousPages =
    parseSplitViewPagesFromWorkspacePathname(previousPathname);
  const pages = parseSplitViewPagesFromWorkspacePathname(pathname);
  const visiblePages = isDefined(pages) ? Object.values(pages) : [];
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
      visiblePages.some(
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
    return { type: 'close' as const };
  }

  const removedPageIds = stack
    .filter(
      (item) =>
        (item.page === SidePanelPages.CommandMenuEdit ||
          isDefined(item.pageLayoutSidePanelTarget)) &&
        !isEditorTargetOpen(item),
    )
    .map((item) => item.pageId);

  return { type: 'keep' as const, removedPageIds };
};
