import { pointerIntersection } from '@dnd-kit/collision';
import { useSortable } from '@dnd-kit/react/sortable';
import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

import { NAVIGATION_MENU_TAB_DND_GROUPS } from '@/navigation-menu-item/common/constants/NavigationMenuTabDndGroups';
import { NAVIGATION_MENU_TAB_DND_TYPE } from '@/navigation-menu-item/common/constants/NavigationMenuTabDndType';
import { navigationMenuTabDropTargetKeyState } from '@/navigation-menu-item/common/states/navigationMenuTabDropTargetKeyState';
import { getNavigationMenuTabDropTargetKey } from '@/navigation-menu-item/common/utils/getNavigationMenuTabDropTargetKey';
import { DragDropItemSortableHandleRefContext } from '@/ui/utilities/drag-and-drop/context/DragDropItemSortableHandleRefContext';
import { DND_KIT_PLUGINS_WITHOUT_OPTIMISTIC } from '@/ui/utilities/drag-and-drop/constants/DndKitPluginsWithoutOptimistic';
import { DRAG_SOURCE_OPACITY } from '@/ui/utilities/drag-and-drop/constants/DragSourceOpacity';
import { type DragDropItemData } from '@/ui/utilities/drag-and-drop/types/DragDropItemData';
import { preventNativeDragStart } from '@/ui/utilities/drag-and-drop/utils/preventNativeDragStart';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const SORTABLE_COLLISION_PRIORITY = 3;

const StyledSortableTab = styled.span`
  cursor: grab;
  display: flex;
  min-width: 0;
  position: relative;

  &[data-in-more-menu='true'] {
    min-width: 100%;
  }

  &[data-drag-source='true'] {
    opacity: ${DRAG_SOURCE_OPACITY};
  }

  &::before {
    background-color: ${themeCssVariables.color.blue};
    border-radius: ${themeCssVariables.border.radius.sm};
    content: '';
    display: none;
    position: absolute;
  }

  &[data-in-more-menu='false']::before {
    bottom: 0;
    top: 0;
    width: 2px;
  }

  &[data-in-more-menu='true']::before {
    height: 2px;
    left: 0;
    right: 0;
  }

  &[data-drop-indicator]::before {
    display: block;
  }

  &[data-in-more-menu='false'][data-drop-indicator='before']::before {
    left: -2px;
  }

  &[data-in-more-menu='false'][data-drop-indicator='after']::before {
    right: -2px;
  }

  &[data-in-more-menu='true'][data-drop-indicator='before']::before {
    top: -1px;
  }

  &[data-in-more-menu='true'][data-drop-indicator='after']::before {
    bottom: -1px;
  }
`;

type NavigationMenuTabSortableProps = {
  tabId: string;
  index: number;
  isLastInGroup: boolean;
  isInMoreMenu: boolean;
  children: ReactNode;
};

export const NavigationMenuTabSortable = ({
  tabId,
  index,
  isLastInGroup,
  isInMoreMenu,
  children,
}: NavigationMenuTabSortableProps) => {
  const navigationMenuTabDropTargetKey = useAtomStateValue(
    navigationMenuTabDropTargetKeyState,
  );
  const group = isInMoreMenu
    ? NAVIGATION_MENU_TAB_DND_GROUPS.MORE_MENU
    : NAVIGATION_MENU_TAB_DND_GROUPS.TAB_BAR;
  const data: DragDropItemData = {
    droppableId: group,
    index,
    orientation: isInMoreMenu ? 'horizontal' : 'vertical',
  };

  const { ref, handleRef, isDragSource } = useSortable({
    id: tabId,
    index,
    group,
    type: NAVIGATION_MENU_TAB_DND_TYPE,
    accept: NAVIGATION_MENU_TAB_DND_TYPE,
    collisionPriority: SORTABLE_COLLISION_PRIORITY,
    collisionDetector: pointerIntersection,
    data,
    transition: null,
    plugins: DND_KIT_PLUGINS_WITHOUT_OPTIMISTIC,
    feedback: 'clone',
  });

  const getDropIndicator = () => {
    if (isDragSource) {
      return undefined;
    }

    if (
      navigationMenuTabDropTargetKey ===
      getNavigationMenuTabDropTargetKey({ droppableId: group, index })
    ) {
      return 'before';
    }

    return isLastInGroup &&
      navigationMenuTabDropTargetKey ===
        getNavigationMenuTabDropTargetKey({
          droppableId: group,
          index: index + 1,
        })
      ? 'after'
      : undefined;
  };

  return (
    <StyledSortableTab
      ref={ref}
      data-navigation-menu-tab-sortable
      data-in-more-menu={isInMoreMenu}
      data-drag-source={isDragSource}
      data-drop-indicator={getDropIndicator()}
      onDragStart={preventNativeDragStart}
    >
      <DragDropItemSortableHandleRefContext.Provider value={handleRef}>
        {children}
      </DragDropItemSortableHandleRefContext.Provider>
    </StyledSortableTab>
  );
};
