import { useDragDropMonitor } from '@dnd-kit/react';
import { useStore } from 'jotai';
import { NavigationMenuItemType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { NAVIGATION_MENU_TAB_DND_TYPE } from '@/navigation-menu-item/common/constants/NavigationMenuTabDndType';
import { NAVIGATION_MENU_TAB_MORE_BUTTON_DROPPABLE_ID } from '@/navigation-menu-item/common/constants/NavigationMenuTabMoreButtonDroppableId';
import { isNavigationMenuTabDraggingState } from '@/navigation-menu-item/common/states/isNavigationMenuTabDraggingState';
import { navigationMenuItemsDraftState } from '@/navigation-menu-item/common/states/navigationMenuItemsDraftState';
import { navigationMenuTabDropTargetKeyState } from '@/navigation-menu-item/common/states/navigationMenuTabDropTargetKeyState';
import { computeDndReorderPosition } from '@/navigation-menu-item/common/utils/computeDndReorderPosition';
import { getNavigationMenuContainersInDisplayOrder } from '@/navigation-menu-item/common/utils/getNavigationMenuContainersInDisplayOrder';
import { getNavigationMenuTabDropTargetKey } from '@/navigation-menu-item/common/utils/getNavigationMenuTabDropTargetKey';
import { resolveNavigationMenuTabDrop } from '@/navigation-menu-item/display/dnd/utils/resolveNavigationMenuTabDrop';
import { useNavigationMenuItemEditController } from '@/navigation-menu-item/edit/hooks/useNavigationMenuItemEditController';
import { NAVIGATION_DRAWER_MORE_TABS_DROPDOWN_ID } from '@/navigation/constants/NavigationDrawerMoreTabsDropdownId';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { type DragDropItemData } from '@/ui/utilities/drag-and-drop/types/DragDropItemData';
import { type DragDropProviderDragEndEvent } from '@/ui/utilities/drag-and-drop/types/DragDropProviderDragEndEvent';

type NavigationMenuTabDragOperation =
  DragDropProviderDragEndEvent<DragDropItemData>['operation'];

export const NavigationMenuTabReorderEffect = () => {
  const store = useStore();
  const { openDropdown } = useOpenDropdown();
  const { updateItem } = useNavigationMenuItemEditController('workspace');

  const getTabsInDisplayOrder = () =>
    getNavigationMenuContainersInDisplayOrder({
      navigationMenuItems: store.get(navigationMenuItemsDraftState.atom) ?? [],
      type: NavigationMenuItemType.TAB,
      containerId: null,
    });

  const getTabDrop = ({
    source,
    target,
    position,
  }: NavigationMenuTabDragOperation) => {
    const sourceIndex = source?.data?.index;

    if (
      source?.type !== NAVIGATION_MENU_TAB_DND_TYPE ||
      !isDefined(sourceIndex)
    ) {
      return null;
    }

    return resolveNavigationMenuTabDrop({
      target,
      pointer: position.current,
      sourceIndex,
      tabCount: getTabsInDisplayOrder().length,
    });
  };

  const updateDropTargetKey = (operation: NavigationMenuTabDragOperation) => {
    if (operation.source?.type !== NAVIGATION_MENU_TAB_DND_TYPE) {
      return;
    }

    const tabDrop = getTabDrop(operation);

    store.set(
      navigationMenuTabDropTargetKeyState.atom,
      isDefined(tabDrop)
        ? getNavigationMenuTabDropTargetKey({
            droppableId: tabDrop.droppableId,
            index: tabDrop.dropTargetIndex,
          })
        : null,
    );
  };

  useDragDropMonitor<DragDropItemData>({
    onDragStart: ({ operation }) => {
      if (operation.source?.type === NAVIGATION_MENU_TAB_DND_TYPE) {
        store.set(isNavigationMenuTabDraggingState.atom, true);
      }
    },
    onDragOver: ({ operation }) => updateDropTargetKey(operation),
    onDragMove: ({ operation }) => updateDropTargetKey(operation),
    onDragEnd: ({ operation, canceled }) => {
      if (operation.source?.type !== NAVIGATION_MENU_TAB_DND_TYPE) {
        return;
      }

      store.set(navigationMenuTabDropTargetKeyState.atom, null);
      requestAnimationFrame(() =>
        store.set(isNavigationMenuTabDraggingState.atom, false),
      );

      const tabDrop = getTabDrop(operation);
      const tabId = String(operation.source.id);

      if (!canceled && isDefined(tabDrop)) {
        void updateItem(tabId, {
          position: computeDndReorderPosition({
            sortedList: getTabsInDisplayOrder(),
            draggableId: tabId,
            destinationIndex: tabDrop.dropTargetIndex,
          }),
        });
      }

      if (
        operation.target?.id === NAVIGATION_MENU_TAB_MORE_BUTTON_DROPPABLE_ID
      ) {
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
