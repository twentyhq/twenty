import { useContext } from 'react';
import { Dropdown } from 'twenty-ui/components/navigation';
import { useIcons } from 'twenty-ui/icon/provider';

import { NAVIGATION_MENU_TAB_ICON_DEFAULT } from '@/navigation-menu-item/common/constants/NavigationMenuTabIconDefault';
import { type NamedNavigationMenuItem } from '@/navigation-menu-item/common/types/NamedNavigationMenuItem';
import { useGetNavigationMenuTabLabel } from '@/navigation-menu-item/display/hooks/useGetNavigationMenuTabLabel';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';
import { DragDropItemSortableHandleRefContext } from '@/ui/utilities/drag-and-drop/context/DragDropItemSortableHandleRefContext';

type MainNavigationDrawerMoreTabsMenuItemProps = {
  tab: Pick<NamedNavigationMenuItem, 'id' | 'name' | 'icon'>;
  isSelected: boolean;
  isDragging: boolean;
  onSelect: () => void;
};

export const MainNavigationDrawerMoreTabsMenuItem = ({
  tab,
  isSelected,
  isDragging,
  onSelect,
}: MainNavigationDrawerMoreTabsMenuItemProps) => {
  const { getIcon } = useIcons();
  const getNavigationMenuTabLabel = useGetNavigationMenuTabLabel();
  const sortableHandleRef = useContext(DragDropItemSortableHandleRefContext);

  return (
    <Dropdown.OptionItem
      ref={sortableHandleRef}
      startIcon={
        <SelectOptionIcon
          Icon={getIcon(tab.icon ?? NAVIGATION_MENU_TAB_ICON_DEFAULT)}
        />
      }
      selected={isSelected}
      closeOnSelect={!isDragging}
      onSelect={() => {
        if (!isDragging) {
          onSelect();
        }
      }}
    >
      {getNavigationMenuTabLabel(tab)}
    </Dropdown.OptionItem>
  );
};
