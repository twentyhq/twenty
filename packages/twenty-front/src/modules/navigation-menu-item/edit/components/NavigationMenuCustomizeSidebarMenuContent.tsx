import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconPaint } from 'twenty-ui/icon';

import { useEnterLayoutCustomizationMode } from '@/layout-customization/hooks/useEnterLayoutCustomizationMode';
import { navigationMenuItemIdToRenameState } from '@/navigation-menu-item/common/states/navigationMenuItemIdToRenameState';
import { NavigationMenuItemSelectableItem } from '@/navigation-menu-item/edit/components/NavigationMenuItemSelectableItem';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';

type NavigationMenuCustomizeSidebarMenuContentProps = {
  tabId?: string;
};

export const NavigationMenuCustomizeSidebarMenuContent = ({
  tabId,
}: NavigationMenuCustomizeSidebarMenuContentProps) => {
  const { t } = useLingui();
  const { closeDropdown } = useCloseDropdown();
  const { enterLayoutCustomizationMode } = useEnterLayoutCustomizationMode();
  const setNavigationMenuItemIdToRename = useSetAtomState(
    navigationMenuItemIdToRenameState,
  );

  return (
    <Dropdown.Section>
      <NavigationMenuItemSelectableItem
        item={{
          id: 'customize-sidebar',
          label: isDefined(tabId) ? t`Customize tab` : t`Customize sidebar`,
          Icon: IconPaint,
          onClick: () => {
            closeDropdown();

            if (enterLayoutCustomizationMode() && isDefined(tabId)) {
              setNavigationMenuItemIdToRename(tabId);
            }
          },
        }}
      />
    </Dropdown.Section>
  );
};
