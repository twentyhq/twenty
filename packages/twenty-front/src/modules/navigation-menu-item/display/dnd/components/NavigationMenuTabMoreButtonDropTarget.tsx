import { pointerIntersection } from '@dnd-kit/collision';
import { useDroppable } from '@dnd-kit/react';
import { styled } from '@linaria/react';

import { NAVIGATION_MENU_TAB_DND_TYPE } from '@/navigation-menu-item/common/constants/NavigationMenuTabDndType';
import { NAVIGATION_MENU_TAB_MORE_BUTTON_DROPPABLE_ID } from '@/navigation-menu-item/common/constants/NavigationMenuTabMoreButtonDroppableId';
import { StyledNavigationMenuTabDropHighlight } from '@/navigation-menu-item/display/dnd/components/StyledNavigationMenuTabDropHighlight';

const MORE_BUTTON_COLLISION_PRIORITY = 5;

const StyledMoreButtonDropOverlay = styled(
  StyledNavigationMenuTabDropHighlight,
)`
  inset: 0;
  pointer-events: none;
  position: absolute;
`;

export const NavigationMenuTabMoreButtonDropTarget = () => {
  const { ref, isDropTarget } = useDroppable({
    id: NAVIGATION_MENU_TAB_MORE_BUTTON_DROPPABLE_ID,
    accept: NAVIGATION_MENU_TAB_DND_TYPE,
    collisionDetector: pointerIntersection,
    collisionPriority: MORE_BUTTON_COLLISION_PRIORITY,
  });

  return (
    <StyledMoreButtonDropOverlay
      ref={ref}
      aria-hidden="true"
      data-drag-over={isDropTarget}
    />
  );
};
