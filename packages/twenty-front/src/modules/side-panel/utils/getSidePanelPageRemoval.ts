import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type MorphItem } from '@/object-record/multiple-objects/types/MorphItem';
import { type SidePanelNavigationStackItem } from '@/side-panel/states/sidePanelNavigationStackState';
import { getShowPageTabListComponentId } from '@/ui/layout/show-page/utils/getShowPageTabListComponentId';

export const getSidePanelPageRemoval = ({
  pageId,
  stack,
  morphItemsByPage,
}: {
  pageId: string;
  stack: SidePanelNavigationStackItem[];
  morphItemsByPage: ReadonlyMap<string, MorphItem[]>;
}) => {
  const isCurrentPage = stack.at(-1)?.pageId === pageId;

  if (isCurrentPage && stack.length === 1) {
    return { type: 'close' as const };
  }

  const removedItems = isCurrentPage
    ? stack.slice(-1)
    : stack.filter((page) => page.pageId === pageId);

  if (!isNonEmptyArray(removedItems)) {
    return { type: 'skip' as const };
  }

  const remainingItems = isCurrentPage
    ? stack.slice(0, -1)
    : stack.filter((page) => page.pageId !== pageId);
  const remainingMorphItemsByPage = new Map(morphItemsByPage);
  const shouldClearPageState = !remainingItems.some(
    (item) => item.pageId === pageId,
  );

  if (shouldClearPageState) {
    remainingMorphItemsByPage.delete(pageId);
  }
  const morphItem = morphItemsByPage.get(pageId)?.[0];
  const shouldResetTabList = shouldClearPageState && isDefined(morphItem);
  const tabListId = shouldResetTabList
    ? getShowPageTabListComponentId({
        pageId,
        targetObjectId: morphItem.recordId,
      })
    : undefined;

  return {
    type: 'remove' as const,
    remainingItems,
    removedItems,
    remainingMorphItemsByPage,
    tabListId,
    isCurrentPage,
    shouldClearPageState,
  };
};
