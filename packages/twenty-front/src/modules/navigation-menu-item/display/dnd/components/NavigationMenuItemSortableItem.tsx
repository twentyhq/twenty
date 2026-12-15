import { SortableKeyboardPlugin } from '@dnd-kit/dom/sortable';
import { useDragOperation } from '@dnd-kit/react';
import { useSortable } from '@dnd-kit/react/sortable';
import { styled } from '@linaria/react';
import { type ReactNode } from 'react';

import { SortableDropTargetRefContext } from '@/navigation-menu-item/common/contexts/SortableDropTargetRefContext';

const SORTABLE_COLLISION_PRIORITY = 3;

const PLUGINS_WITHOUT_OPTIMISTIC = [SortableKeyboardPlugin];

const DRAG_SOURCE_TRANSITION = {
  duration: 0,
  idle: false,
};

const StyledSortableRoot = styled.div`
  min-height: 0;
  position: relative;
`;

type NavigationMenuItemSortableItemProps = {
  children: ReactNode;
  disabled?: boolean;
  group: string;
  id: string;
  index: number;
};

export const NavigationMenuItemSortableItem = ({
  id,
  index,
  group,
  disabled = false,
  children,
}: NavigationMenuItemSortableItemProps) => {
  const { source: dragSource } = useDragOperation();

  const { handleRef, ref, targetRef } = useSortable({
    id,
    index,
    group,
    collisionPriority: SORTABLE_COLLISION_PRIORITY,
    data: {
      sourceDroppableId: group,
      sourceIndex: index,
    },
    disabled,
    transition: dragSource?.id === id ? DRAG_SOURCE_TRANSITION : null,
    plugins: PLUGINS_WITHOUT_OPTIMISTIC,
    feedback: 'clone',
  });

  return (
    <SortableDropTargetRefContext.Provider value={targetRef}>
      <StyledSortableRoot
        data-navigation-menu-row-key={id}
        ref={(el) => {
          ref(el);
          handleRef?.(el);
        }}
      >
        {children}
      </StyledSortableRoot>
    </SortableDropTargetRefContext.Provider>
  );
};
