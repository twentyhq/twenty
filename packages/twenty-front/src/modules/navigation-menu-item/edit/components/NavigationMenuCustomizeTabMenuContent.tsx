import { useLingui } from '@lingui/react/macro';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconPaint } from 'twenty-ui/icon';

import { useEnterLayoutCustomizationMode } from '@/layout-customization/hooks/useEnterLayoutCustomizationMode';
import { navigationMenuItemIdToRenameState } from '@/navigation-menu-item/common/states/navigationMenuItemIdToRenameState';
import { NavigationMenuItemSelectableItem } from '@/navigation-menu-item/edit/components/NavigationMenuItemSelectableItem';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';

type NavigationMenuCustomizeTabMenuContentProps = {
  tabId: string;
};

export const NavigationMenuCustomizeTabMenuContent = ({
  tabId,
}: NavigationMenuCustomizeTabMenuContentProps) => {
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
          id: 'customize-tab',
          label: t`Customize tab`,
          Icon: IconPaint,
          onClick: () => {
            closeDropdown();

            if (enterLayoutCustomizationMode()) {
              setNavigationMenuItemIdToRename(tabId);
            }
          },
        }}
      />
    </Dropdown.Section>
  );
};
