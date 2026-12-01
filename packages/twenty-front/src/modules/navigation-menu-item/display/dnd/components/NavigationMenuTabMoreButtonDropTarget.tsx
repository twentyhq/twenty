import { pointerIntersection } from '@dnd-kit/collision';
import { useDroppable } from '@dnd-kit/react';
import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

import { NAVIGATION_MENU_TAB_DND_TYPE } from '@/navigation-menu-item/common/constants/NavigationMenuTabDndType';
import { NAVIGATION_MENU_TAB_MORE_BUTTON_DROPPABLE_ID } from '@/navigation-menu-item/common/constants/NavigationMenuTabMoreButtonDroppableId';

const MORE_BUTTON_COLLISION_PRIORITY = 5;

const StyledMoreButtonDropTarget = styled.span`
  border-radius: ${themeCssVariables.border.radius.smRound};
  display: flex;
  transition: box-shadow 150ms ease-in-out;

  &[data-drag-over='true'] {
    background-color: ${themeCssVariables.background.transparent.blue};
    box-shadow: 0 0 0 1px ${themeCssVariables.color.blue};
  }
`;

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
    <StyledMoreButtonDropTarget ref={ref} data-drag-over={isDropTarget}>
      {children}
    </StyledMoreButtonDropTarget>
  );
};
