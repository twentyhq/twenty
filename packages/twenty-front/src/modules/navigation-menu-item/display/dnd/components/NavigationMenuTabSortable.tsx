import { pointerIntersection } from '@dnd-kit/collision';
import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

import { NAVIGATION_MENU_TAB_DND_GROUPS } from '@/navigation-menu-item/common/constants/NavigationMenuTabDndGroups';
import { NAVIGATION_MENU_TAB_DND_TYPE } from '@/navigation-menu-item/common/constants/NavigationMenuTabDndType';
import { navigationMenuTabDropTargetKeyState } from '@/navigation-menu-item/common/states/navigationMenuTabDropTargetKeyState';
import { getNavigationMenuTabDropTargetKey } from '@/navigation-menu-item/common/utils/getNavigationMenuTabDropTargetKey';
import { DragDropItemSortableCell } from '@/ui/utilities/drag-and-drop/components/DragDropItemSortableCell';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const StyledDropIndicator = styled.span`
  display: flex;
  min-width: 0;
  position: relative;

  &[data-in-more-menu='true'] {
    min-width: 100%;
  }

  &::before {
    background-color: ${themeCssVariables.accent.accent9};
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
    bottom: -1px;
  }

  &[data-in-more-menu='true'][data-drop-indicator='after']::before {
    top: -1px;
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

  const getDropIndicator = () => {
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
    <DragDropItemSortableCell
      id={tabId}
      index={index}
      group={group}
      type={NAVIGATION_MENU_TAB_DND_TYPE}
      accept={NAVIGATION_MENU_TAB_DND_TYPE}
      collisionDetector={pointerIntersection}
      orientation={isInMoreMenu ? 'horizontal' : 'vertical'}
      hasTransition={false}
      fadeSourceWhileDragging
      fill
    >
      <StyledDropIndicator
        data-navigation-menu-tab-sortable
        data-in-more-menu={isInMoreMenu}
        data-drop-indicator={getDropIndicator()}
      >
        {children}
      </StyledDropIndicator>
    </DragDropItemSortableCell>
  );
};
