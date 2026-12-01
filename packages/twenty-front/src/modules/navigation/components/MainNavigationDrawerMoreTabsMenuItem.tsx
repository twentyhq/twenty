import { useLingui } from '@lingui/react/macro';
import { useContext } from 'react';
import { LightIconButton } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconDotsVertical } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';

import { NAVIGATION_MENU_TAB_ICON_DEFAULT } from '@/navigation-menu-item/common/constants/NavigationMenuTabIconDefault';
import { type NamedNavigationMenuItem } from '@/navigation-menu-item/common/types/NamedNavigationMenuItem';
import { useGetNavigationMenuTabLabel } from '@/navigation-menu-item/display/hooks/useGetNavigationMenuTabLabel';
import { navigationMenuItemIdToRenameState } from '@/navigation-menu-item/common/states/navigationMenuItemIdToRenameState';
import { NavigationMenuItemDropdownOpenEffect } from '@/navigation-menu-item/edit/effect-components/NavigationMenuItemDropdownOpenEffect';
import { NavigationMenuTabMenuContent } from '@/navigation-menu-item/edit/components/NavigationMenuTabMenuContent';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { DragDropItemSortableHandleRefContext } from '@/ui/utilities/drag-and-drop/context/DragDropItemSortableHandleRefContext';
import { isDropdownOpenComponentState } from '@/ui/layout/dropdown/states/isDropdownOpenComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';

type MainNavigationDrawerMoreTabsMenuItemProps = {
  tab: Pick<NamedNavigationMenuItem, 'id' | 'name' | 'icon'>;
  isSelected: boolean;
  isDragging: boolean;
  isEditable: boolean;
  onSelect: () => void;
};

export const MainNavigationDrawerMoreTabsMenuItem = ({
  tab,
  isSelected,
  isDragging,
  isEditable,
  onSelect,
}: MainNavigationDrawerMoreTabsMenuItemProps) => {
  const { t } = useLingui();
  const { getIcon } = useIcons();
  const getNavigationMenuTabLabel = useGetNavigationMenuTabLabel();
  const sortableHandleRef = useContext(DragDropItemSortableHandleRefContext);
  const [navigationMenuItemIdToRename, setNavigationMenuItemIdToRename] =
    useAtomState(navigationMenuItemIdToRenameState);
  const tabMenuDropdownId = `navigation-menu-more-tab-menu-${tab.id}`;
  const isDropdownOpen = useAtomComponentStateValue(
    isDropdownOpenComponentState,
    tabMenuDropdownId,
  );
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
      indicator={isEditable ? 'none' : 'check'}
      actionsVisibility={isDropdownOpen ? 'always' : 'hover'}
      actions={
        isEditable && (
          <DropdownRoot dropdownId={tabMenuDropdownId} type="menu">
            {navigationMenuItemIdToRename === tab.id && (
              <NavigationMenuItemDropdownOpenEffect
                dropdownId={tabMenuDropdownId}
                onOpen={() => setNavigationMenuItemIdToRename(null)}
              />
            )}
            <Dropdown.Trigger
              render={
                <LightIconButton
                  size="sm"
                  emphasis="subtle"
                  aria-label={t`${tabLabel} tab actions`}
                  onPointerDownCapture={(event) => event.stopPropagation()}
                  onClick={(event) => event.stopPropagation()}
                >
                  <IconDotsVertical />
                </LightIconButton>
              }
            />
            <DropdownContent
              side="right"
              align="start"
              width={GenericDropdownContentWidth.Large}
              aria-label={t`Tab actions`}
            >
              <NavigationMenuTabMenuContent tab={tab} />
            </DropdownContent>
          </DropdownRoot>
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
