import { useDragDropMonitor } from '@dnd-kit/react';
import { isSortable } from '@dnd-kit/react/sortable';
import { useStore } from 'jotai';
import { NavigationMenuItemType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { NAVIGATION_MENU_TAB_DND_TYPE } from '@/navigation-menu-item/common/constants/NavigationMenuTabDndType';
import { navigationMenuItemsDraftState } from '@/navigation-menu-item/common/states/navigationMenuItemsDraftState';
import { getNavigationMenuContainersInDisplayOrder } from '@/navigation-menu-item/common/utils/getNavigationMenuContainersInDisplayOrder';
import { getReorderedNavigationMenuTabPositions } from '@/navigation-menu-item/common/utils/getReorderedNavigationMenuTabPositions';

export const NavigationMenuTabReorderEffect = () => {
  const store = useStore();

  useDragDropMonitor({
    onDragEnd: ({ operation, canceled }) => {
      const { source } = operation;

      if (
        canceled ||
        !isDefined(source) ||
        source.type !== NAVIGATION_MENU_TAB_DND_TYPE ||
        !isSortable(source) ||
        source.initialIndex === source.index
      ) {
        return;
      }

      const draft = store.get(navigationMenuItemsDraftState.atom);

      if (!isDefined(draft)) {
        return;
      }

      const reorderedPositions = getReorderedNavigationMenuTabPositions({
        tabs: getNavigationMenuContainersInDisplayOrder({
          navigationMenuItems: draft,
          type: NavigationMenuItemType.TAB,
          containerId: null,
        }),
        fromIndex: source.initialIndex,
        toIndex: source.index,
      });

      store.set(
        navigationMenuItemsDraftState.atom,
        draft.map((item) => {
          const position = reorderedPositions.get(item.id);

          return isDefined(position) ? { ...item, position } : item;
        }),
      );
    },
  });

  return null;
};
