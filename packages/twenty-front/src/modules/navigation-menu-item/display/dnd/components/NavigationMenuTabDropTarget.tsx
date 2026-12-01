import { useDroppable } from '@dnd-kit/react';
import { pointerIntersection } from '@dnd-kit/collision';
import { type ReactNode, useContext } from 'react';

import { StyledNavigationMenuTabDropHighlight } from '@/navigation-menu-item/display/dnd/components/StyledNavigationMenuTabDropHighlight';
import { NAVIGATION_MENU_TAB_DND_TYPE } from '@/navigation-menu-item/common/constants/NavigationMenuTabDndType';
import { NAVIGATION_MENU_ITEM_APPEND_INDEX } from '@/navigation-menu-item/common/constants/NavigationMenuItemAppendIndex';
import { NavigationDropTargetContext } from '@/navigation-menu-item/common/contexts/NavigationDropTargetContext';
import type { DroppableData } from '@/navigation-menu-item/common/types/NavigationMenuItemDndKitDroppableData';
import { getNavigationMenuItemListDroppableId } from '@/navigation-menu-item/common/utils/getNavigationMenuItemListDroppableId';

const TAB_DROP_TARGET_COLLISION_PRIORITY = 5;

type NavigationMenuTabDropTargetProps = {
  tabId: string | null;
  children: ReactNode;
};

export const NavigationMenuTabDropTarget = ({
  tabId,
  children,
}: NavigationMenuTabDropTargetProps) => {
  const { activeDropTargetId, forbiddenDropTargetId } = useContext(
    NavigationDropTargetContext,
  );

  const droppableId = getNavigationMenuItemListDroppableId({
    parentId: tabId,
    navigationMenuItemSection: 'workspace',
  });
  const id = `navigation-menu-tab-drop-target-${tabId ?? 'home'}`;
  const data: DroppableData = {
    droppableId,
    index: NAVIGATION_MENU_ITEM_APPEND_INDEX,
  };

  const { ref } = useDroppable({
    id,
    collisionPriority: TAB_DROP_TARGET_COLLISION_PRIORITY,
    collisionDetector: pointerIntersection,
    accept: (source) => source.type !== NAVIGATION_MENU_TAB_DND_TYPE,
    data,
  });

  return (
    <StyledNavigationMenuTabDropHighlight
      ref={ref}
      data-drag-over={activeDropTargetId === id && forbiddenDropTargetId !== id}
    >
      {children}
    </StyledNavigationMenuTabDropHighlight>
  );
};
