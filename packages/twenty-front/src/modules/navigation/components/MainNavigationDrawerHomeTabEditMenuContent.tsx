import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconReload } from 'twenty-ui/icon';

import { NAVIGATION_MENU_RESET_HOME_DIALOG_ID } from '@/navigation-menu-item/edit/reset-home/constants/NavigationMenuResetHomeDialogId';
import { useHomeNavigationMenuTab } from '@/navigation-menu-item/display/hooks/useHomeNavigationMenuTab';
import { NavigationMenuItemContainerNameEditor } from '@/navigation-menu-item/edit/components/NavigationMenuItemContainerNameEditor';
import { NavigationMenuItemSelectableItem } from '@/navigation-menu-item/edit/components/NavigationMenuItemSelectableItem';
import { useNavigationMenuItemVisibilityOption } from '@/navigation-menu-item/edit/hooks/useNavigationMenuItemVisibilityOption';
import { NAVIGATION_DRAWER_HOME_TAB_MENU_DROPDOWN_ID } from '@/navigation/constants/NavigationDrawerHomeTabMenuDropdownId';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';

export const MainNavigationDrawerHomeTabEditMenuContent = () => {
  const { t } = useLingui();
  const { closeDropdown } = useCloseDropdown();
  const { homeNavigationMenuTab } = useHomeNavigationMenuTab();
  const { openDialog } = useDialog();
  const visibilityOption = useNavigationMenuItemVisibilityOption(
    homeNavigationMenuTab,
  );

  return (
    <>
      {isDefined(homeNavigationMenuTab) && (
        <>
          <NavigationMenuItemContainerNameEditor
            item={homeNavigationMenuTab}
            placeholder={t`Tab name`}
            hasIconPicker
            onSubmit={() =>
              closeDropdown(NAVIGATION_DRAWER_HOME_TAB_MENU_DROPDOWN_ID)
            }
          />
          <Dropdown.Separator />
        </>
      )}
      <Dropdown.Section>
        {isDefined(visibilityOption) && (
          <NavigationMenuItemSelectableItem item={visibilityOption} />
        )}
        <NavigationMenuItemSelectableItem
          item={{
            id: 'reset-home',
            label: t`Reset Home`,
            Icon: IconReload,
            onClick: () => openDialog(NAVIGATION_MENU_RESET_HOME_DIALOG_ID),
          }}
        />
      </Dropdown.Section>
    </>
  );
};
