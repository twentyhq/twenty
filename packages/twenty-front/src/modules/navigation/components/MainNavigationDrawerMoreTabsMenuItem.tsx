import { useLingui } from '@lingui/react/macro';
import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { Dropdown, useDropdownPage } from 'twenty-ui/components/navigation';
import { IconDotsVertical } from 'twenty-ui/icon';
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
  onEdit?: () => void;
  editPageId: string;
};

export const MainNavigationDrawerMoreTabsMenuItem = ({
  tab,
  isSelected,
  isDragging,
  onSelect,
  onEdit,
  editPageId,
}: MainNavigationDrawerMoreTabsMenuItemProps) => {
  const { t } = useLingui();
  const { goToPage } = useDropdownPage();
  const { getIcon } = useIcons();
  const getNavigationMenuTabLabel = useGetNavigationMenuTabLabel();
  const sortableHandleRef = useContext(DragDropItemSortableHandleRefContext);
  const tabLabel = getNavigationMenuTabLabel(tab);

  return (
    <Dropdown.OptionItem
      ref={sortableHandleRef}
      startIcon={
        <SelectOptionIcon
          Icon={getIcon(tab.icon ?? NAVIGATION_MENU_TAB_ICON_DEFAULT)}
        />
      }
      selected={isSelected}
      actionsVisibility="hover"
      actions={
        isDefined(onEdit) && (
          <LightIconButton
            size="sm"
            emphasis="subtle"
            aria-label={t`Edit ${tabLabel} tab`}
            onPointerDownCapture={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              onEdit();
              goToPage(editPageId);
            }}
          >
            <IconDotsVertical />
          </LightIconButton>
        )
      }
      closeOnSelect={!isDragging}
      onSelect={() => {
        if (!isDragging) {
          onSelect();
        }
      }}
    >
      {tabLabel}
    </Dropdown.OptionItem>
  );
};
