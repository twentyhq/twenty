import { isDefined } from 'twenty-shared/utils';

import { NAVIGATION_MENU_TAB_DND_GROUPS } from '@/navigation-menu-item/common/constants/NavigationMenuTabDndGroups';
import { NAVIGATION_MENU_TAB_MORE_BUTTON_DROPPABLE_ID } from '@/navigation-menu-item/common/constants/NavigationMenuTabMoreButtonDroppableId';
import { type DragDropItemData } from '@/ui/utilities/drag-and-drop/types/DragDropItemData';
import { type DragDropProviderDropTarget } from '@/ui/utilities/drag-and-drop/types/DragDropProviderDropTarget';
import {
  type ResolvedDrop,
  resolveDropFromPointer,
} from '@/ui/utilities/drag-and-drop/utils/resolveDropFromPointer';

export const resolveNavigationMenuTabDrop = ({
  target,
  pointer,
  sourceIndex,
  tabCount,
}: {
  target: DragDropProviderDropTarget<DragDropItemData>;
  pointer: { x: number; y: number };
  sourceIndex: number;
  tabCount: number;
}): ResolvedDrop | null => {
  if (!isDefined(target)) {
    return null;
  }

  const resolvedDrop =
    target.id === NAVIGATION_MENU_TAB_MORE_BUTTON_DROPPABLE_ID
      ? {
          droppableId: NAVIGATION_MENU_TAB_MORE_BUTTON_DROPPABLE_ID,
          dropTargetIndex: tabCount,
        }
      : resolveDropFromPointer({
          target,
          pointer,
          getDroppableItemCount: () => tabCount,
        });

  if (!isDefined(resolvedDrop)) {
    return null;
  }

  const isTabDroppable = [
    NAVIGATION_MENU_TAB_DND_GROUPS.TAB_BAR,
    NAVIGATION_MENU_TAB_DND_GROUPS.MORE_MENU,
    NAVIGATION_MENU_TAB_MORE_BUTTON_DROPPABLE_ID,
  ].some((droppableId) => droppableId === resolvedDrop.droppableId);

  if (!isTabDroppable) {
    return null;
  }

  const targetIndex = target.data?.index;
  const isBottomUpMenuTarget =
    resolvedDrop.droppableId === NAVIGATION_MENU_TAB_DND_GROUPS.MORE_MENU &&
    isDefined(targetIndex);
  const dropTargetIndex = isBottomUpMenuTarget
    ? resolvedDrop.dropTargetIndex === targetIndex
      ? targetIndex + 1
      : targetIndex
    : resolvedDrop.dropTargetIndex;

  if (dropTargetIndex === sourceIndex || dropTargetIndex === sourceIndex + 1) {
    return null;
  }

  return { droppableId: resolvedDrop.droppableId, dropTargetIndex };
};
