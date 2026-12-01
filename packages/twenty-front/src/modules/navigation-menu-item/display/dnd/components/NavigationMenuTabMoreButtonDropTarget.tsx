import { pointerIntersection } from '@dnd-kit/collision';
import { useDroppable } from '@dnd-kit/react';
import { type ReactNode } from 'react';

import { StyledNavigationMenuTabDropHighlight } from '@/navigation-menu-item/display/dnd/components/StyledNavigationMenuTabDropHighlight';
import { NAVIGATION_MENU_TAB_DND_TYPE } from '@/navigation-menu-item/common/constants/NavigationMenuTabDndType';
import { NAVIGATION_MENU_TAB_MORE_BUTTON_DROPPABLE_ID } from '@/navigation-menu-item/common/constants/NavigationMenuTabMoreButtonDroppableId';

const MORE_BUTTON_COLLISION_PRIORITY = 5;

type NavigationMenuTabMoreButtonDropTargetProps = {
  children: ReactNode;
};

export const NavigationMenuTabMoreButtonDropTarget = ({
  children,
}: NavigationMenuTabMoreButtonDropTargetProps) => {
  const { ref, isDropTarget } = useDroppable({
    id: NAVIGATION_MENU_TAB_MORE_BUTTON_DROPPABLE_ID,
    accept: NAVIGATION_MENU_TAB_DND_TYPE,
    collisionDetector: pointerIntersection,
    collisionPriority: MORE_BUTTON_COLLISION_PRIORITY,
  });

  return (
    <StyledNavigationMenuTabDropHighlight
      ref={ref}
      data-drag-over={isDropTarget}
    >
      {children}
    </StyledNavigationMenuTabDropHighlight>
  );
};
