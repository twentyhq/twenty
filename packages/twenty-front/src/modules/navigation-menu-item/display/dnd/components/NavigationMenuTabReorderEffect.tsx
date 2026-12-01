import { useDragDropMonitor } from '@dnd-kit/react';
import { useStore } from 'jotai';
import { NavigationMenuItemType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { NAVIGATION_MENU_TAB_DND_GROUPS } from '@/navigation-menu-item/common/constants/NavigationMenuTabDndGroups';
import { NAVIGATION_MENU_TAB_DND_TYPE } from '@/navigation-menu-item/common/constants/NavigationMenuTabDndType';
import { NAVIGATION_MENU_TAB_MORE_BUTTON_DROPPABLE_ID } from '@/navigation-menu-item/common/constants/NavigationMenuTabMoreButtonDroppableId';
import { isNavigationMenuTabDraggingState } from '@/navigation-menu-item/common/states/isNavigationMenuTabDraggingState';
import { navigationMenuItemsDraftState } from '@/navigation-menu-item/common/states/navigationMenuItemsDraftState';
import { navigationMenuTabDropTargetKeyState } from '@/navigation-menu-item/common/states/navigationMenuTabDropTargetKeyState';
import { getNavigationMenuTabDropTargetKey } from '@/navigation-menu-item/common/utils/getNavigationMenuTabDropTargetKey';
import { getNavigationMenuContainersInDisplayOrder } from '@/navigation-menu-item/common/utils/getNavigationMenuContainersInDisplayOrder';
import { getReorderedNavigationMenuTabPositions } from '@/navigation-menu-item/common/utils/getReorderedNavigationMenuTabPositions';
import { NAVIGATION_DRAWER_MORE_TABS_DROPDOWN_ID } from '@/navigation/constants/NavigationDrawerMoreTabsDropdownId';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { type DragDropItemData } from '@/ui/utilities/drag-and-drop/types/DragDropItemData';
import { type DragDropProviderDropTarget } from '@/ui/utilities/drag-and-drop/types/DragDropProviderDropTarget';
import { resolveDropFromPointer } from '@/ui/utilities/drag-and-drop/utils/resolveDropFromPointer';

type TabDragOperation = {
  source: { type?: unknown; id: unknown } | null;
  target: unknown;
  position: { current: { x: number; y: number } };
};

export const NavigationMenuTabReorderEffect = () => {
  const store = useStore();
  const { openDropdown } = useOpenDropdown();

  const isTabDrag = (operation: TabDragOperation) =>
    operation.source?.type === NAVIGATION_MENU_TAB_DND_TYPE;

  const getTabsInDisplayOrder = () =>
    getNavigationMenuContainersInDisplayOrder({
      navigationMenuItems: store.get(navigationMenuItemsDraftState.atom) ?? [],
      type: NavigationMenuItemType.TAB,
      containerId: null,
    });

  const getResolvedDrop = (operation: TabDragOperation) => {
    const target =
      operation.target as DragDropProviderDropTarget<DragDropItemData>;

    if (!isDefined(target)) {
      return null;
    }

    if (target.id === NAVIGATION_MENU_TAB_MORE_BUTTON_DROPPABLE_ID) {
      return {
        droppableId: NAVIGATION_MENU_TAB_MORE_BUTTON_DROPPABLE_ID,
        dropTargetIndex: getTabsInDisplayOrder().length,
      };
    }

    const resolvedDrop = resolveDropFromPointer({
      target,
      pointer: operation.position.current,
      getDroppableItemCount: () => getTabsInDisplayOrder().length,
    });
    const targetIndex = target.data?.index;

    if (
      resolvedDrop?.droppableId !== NAVIGATION_MENU_TAB_DND_GROUPS.MORE_MENU ||
      !isDefined(targetIndex)
    ) {
      return resolvedDrop;
    }

    return {
      ...resolvedDrop,
      dropTargetIndex:
        resolvedDrop.dropTargetIndex === targetIndex
          ? targetIndex + 1
          : targetIndex,
    };
  };

  const updateDropTarget = (operation: TabDragOperation) => {
    if (!isTabDrag(operation)) {
      return;
    }

    const resolvedDrop = getResolvedDrop(operation);

    store.set(
      navigationMenuTabDropTargetKeyState.atom,
      isDefined(resolvedDrop)
        ? getNavigationMenuTabDropTargetKey({
            droppableId: resolvedDrop.droppableId,
            index: resolvedDrop.dropTargetIndex,
          })
        : null,
    );
  };

  useDragDropMonitor({
    onDragStart: ({ operation }) => {
      if (isTabDrag(operation)) {
        store.set(isNavigationMenuTabDraggingState.atom, true);
      }
    },
    onDragOver: ({ operation }) => updateDropTarget(operation),
    onDragMove: ({ operation }) => updateDropTarget(operation),
    onDragEnd: ({ operation, canceled }) => {
      if (!isTabDrag(operation)) {
        return;
      }

      store.set(navigationMenuTabDropTargetKeyState.atom, null);
      requestAnimationFrame(() =>
        store.set(isNavigationMenuTabDraggingState.atom, false),
      );

      const dropIndex = getResolvedDrop(operation)?.dropTargetIndex;
      const draft = store.get(navigationMenuItemsDraftState.atom);

      if (canceled || !isDefined(dropIndex) || !isDefined(draft)) {
        return;
      }

      const tabs = getTabsInDisplayOrder();
      const reorderedPositions = getReorderedNavigationMenuTabPositions({
        tabs,
        tabId: String(operation.source?.id),
        beforeTabId: tabs[dropIndex]?.id ?? null,
      });

      if (reorderedPositions.size > 0) {
        store.set(
          navigationMenuItemsDraftState.atom,
          draft.map((item) => {
            const position = reorderedPositions.get(item.id);

            return isDefined(position) ? { ...item, position } : item;
          }),
        );
      }

      const target = operation.target as { id?: unknown } | null;

      if (target?.id === NAVIGATION_MENU_TAB_MORE_BUTTON_DROPPABLE_ID) {
        requestAnimationFrame(() =>
          openDropdown({
            dropdownComponentInstanceIdFromProps:
              NAVIGATION_DRAWER_MORE_TABS_DROPDOWN_ID,
          }),
        );
      }
    },
  });

  return null;
};
