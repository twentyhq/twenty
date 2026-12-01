import { RestrictToHorizontalAxis } from '@dnd-kit/abstract/modifiers';
import { useSortable } from '@dnd-kit/react/sortable';
import { styled } from '@linaria/react';
import { type ReactNode } from 'react';

import { NAVIGATION_MENU_TAB_DND_GROUP } from '@/navigation-menu-item/common/constants/NavigationMenuTabDndGroup';
import { NAVIGATION_MENU_TAB_DND_TYPE } from '@/navigation-menu-item/common/constants/NavigationMenuTabDndType';
import { DRAG_SOURCE_OPACITY } from '@/ui/utilities/drag-and-drop/constants/DragSourceOpacity';
import { preventNativeDragStart } from '@/ui/utilities/drag-and-drop/utils/preventNativeDragStart';

const TAB_SORTABLE_TRANSITION = {
  duration: 180,
  easing: 'cubic-bezier(0.2, 0, 0, 1)',
  idle: true,
};

const StyledSortableTab = styled.span`
  cursor: grab;
  display: flex;
  min-width: 0;

  &[data-drag-source='true'] {
    opacity: ${DRAG_SOURCE_OPACITY};
  }
`;

type NavigationMenuTabSortableProps = {
  tabId: string;
  index: number;
  children: ReactNode;
};

export const NavigationMenuTabSortable = ({
  tabId,
  index,
  children,
}: NavigationMenuTabSortableProps) => {
  const { ref, handleRef, isDragSource } = useSortable({
    id: tabId,
    index,
    group: NAVIGATION_MENU_TAB_DND_GROUP,
    type: NAVIGATION_MENU_TAB_DND_TYPE,
    accept: NAVIGATION_MENU_TAB_DND_TYPE,
    modifiers: [RestrictToHorizontalAxis],
    transition: TAB_SORTABLE_TRANSITION,
  });

  return (
    <StyledSortableTab
      ref={(element) => {
        ref(element);
        handleRef(element);
      }}
      data-drag-source={isDragSource}
      onDragStart={preventNativeDragStart}
    >
      {children}
    </StyledSortableTab>
  );
};
