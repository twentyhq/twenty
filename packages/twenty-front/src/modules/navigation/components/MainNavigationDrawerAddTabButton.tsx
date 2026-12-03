import { useLingui } from '@lingui/react/macro';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconPlus } from 'twenty-ui/icon';

import { useHiddenNavigationMenuTabs } from '@/navigation-menu-item/edit/hooks/useHiddenNavigationMenuTabs';
import { MainNavigationDrawerRestoreTabOptions } from '@/navigation/components/MainNavigationDrawerRestoreTabOptions';
import { MainNavigationDrawerTab } from '@/navigation/components/MainNavigationDrawerTab';
import { NAVIGATION_DRAWER_ADD_TAB_DROPDOWN_ID } from '@/navigation/constants/NavigationDrawerAddTabDropdownId';
import { useCreateNavigationMenuTab } from '@/navigation/hooks/useCreateNavigationMenuTab';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';

type MainNavigationDrawerAddTabButtonProps = {
  isExpanded: boolean;
  shouldShowTooltip: boolean;
  isLabelHidden: boolean;
};

export const MainNavigationDrawerAddTabButton = ({
  isExpanded,
  shouldShowTooltip,
  isLabelHidden,
}: MainNavigationDrawerAddTabButtonProps) => {
  const { t } = useLingui();
  const { createNavigationMenuTab } = useCreateNavigationMenuTab();
  const hiddenTabs = useHiddenNavigationMenuTabs();
  const hasHiddenTabs = isNonEmptyArray(hiddenTabs);

  const addTabButton = (
    <MainNavigationDrawerTab
      data-navigation-drawer-tab-key="add-tab"
      Icon={IconPlus}
      label={t`Add tab`}
      isActive={false}
      isExpanded={isExpanded}
      isDisabled={false}
      tooltip={t`Add tab`}
      shouldShowTooltip={shouldShowTooltip}
      isLabelHidden={isLabelHidden}
      onClick={hasHiddenTabs ? () => {} : createNavigationMenuTab}
    />
  );

  if (!hasHiddenTabs) {
    return addTabButton;
  }

  return (
    <DropdownRoot
      dropdownId={NAVIGATION_DRAWER_ADD_TAB_DROPDOWN_ID}
      type="menu"
    >
      <Dropdown.Trigger render={addTabButton} />
      <DropdownContent
        side="top"
        align="start"
        width={GenericDropdownContentWidth.Medium}
        aria-label={t`Add tab`}
      >
        <Dropdown.Section>
          <Dropdown.OptionItem
            startIcon={<SelectOptionIcon Icon={IconPlus} />}
            onSelect={createNavigationMenuTab}
          >
            {t`New tab`}
          </Dropdown.OptionItem>
        </Dropdown.Section>
        <Dropdown.Separator />
        <Dropdown.Section>
          <MainNavigationDrawerRestoreTabOptions />
        </Dropdown.Section>
      </DropdownContent>
    </DropdownRoot>
  );
};
