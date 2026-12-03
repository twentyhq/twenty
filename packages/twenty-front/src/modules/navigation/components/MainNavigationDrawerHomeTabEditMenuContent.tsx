import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconReload } from 'twenty-ui/icon';

import { NAVIGATION_MENU_RESET_HOME_DIALOG_ID } from '@/navigation-menu-item/common/constants/NavigationMenuResetHomeDialogId';
import { useHomeNavigationMenuTab } from '@/navigation-menu-item/display/hooks/useHomeNavigationMenuTab';
import { NavigationMenuItemContainerNameEditor } from '@/navigation-menu-item/edit/components/NavigationMenuItemContainerNameEditor';
import { NavigationMenuItemSelectableItem } from '@/navigation-menu-item/edit/components/NavigationMenuItemSelectableItem';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';

type MainNavigationDrawerHomeTabEditMenuContentProps = {
  onNameSubmit: () => void;
};

export const MainNavigationDrawerHomeTabEditMenuContent = ({
  onNameSubmit,
}: MainNavigationDrawerHomeTabEditMenuContentProps) => {
  const { t } = useLingui();
  const { homeNavigationMenuTab } = useHomeNavigationMenuTab();
  const { openDialog } = useDialog();

  return (
    <>
      {isDefined(homeNavigationMenuTab) && (
        <>
          <NavigationMenuItemContainerNameEditor
            item={homeNavigationMenuTab}
            placeholder={t`Tab name`}
            hasIconPicker
            onSubmit={onNameSubmit}
          />
          <Dropdown.Separator />
        </>
      )}
      <Dropdown.Section>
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
