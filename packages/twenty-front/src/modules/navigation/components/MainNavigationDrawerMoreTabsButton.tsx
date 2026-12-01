import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconDotsVertical, IconPlus, IconSettings } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';

import { type InboxChatAttention } from '@/inbox/types/InboxChatAttention';
import { NAVIGATION_MENU_TAB_ICON_DEFAULT } from '@/navigation-menu-item/common/constants/NavigationMenuTabIconDefault';
import { type NamedNavigationMenuItem } from '@/navigation-menu-item/common/types/NamedNavigationMenuItem';
import { useGetNavigationMenuTabLabel } from '@/navigation-menu-item/display/hooks/useGetNavigationMenuTabLabel';
import { MainNavigationDrawerTab } from '@/navigation/components/MainNavigationDrawerTab';
import { StyledNavigationDrawerAttentionDot } from '@/navigation/components/StyledNavigationDrawerAttentionDot';
import { useCreateNavigationMenuTab } from '@/navigation/hooks/useCreateNavigationMenuTab';
import { useSwitchNavigationDrawerTab } from '@/navigation/hooks/useSwitchNavigationDrawerTab';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';
import { NAVIGATION_DRAWER_TABS } from '@/ui/navigation/states/navigationDrawerTabs';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';

const MORE_TABS_DROPDOWN_ID = 'navigation-drawer-more-tabs';

type MainNavigationDrawerMoreTabsButtonProps = {
  hiddenTabs: Pick<NamedNavigationMenuItem, 'id' | 'name' | 'icon'>[];
  activeTabId: string | null;
  isSettingsInMenu: boolean;
  isSettingsActive: boolean;
  isAddTabInMenu: boolean;
  isExpanded: boolean;
  shouldShowTooltip: boolean;
  isLabelHidden: boolean;
  getTabAttention: (tabId: string) => InboxChatAttention | null;
};

export const MainNavigationDrawerMoreTabsButton = ({
  hiddenTabs,
  activeTabId,
  isSettingsInMenu,
  isSettingsActive,
  isAddTabInMenu,
  isExpanded,
  shouldShowTooltip,
  isLabelHidden,
  getTabAttention,
}: MainNavigationDrawerMoreTabsButtonProps) => {
  const { t } = useLingui();
  const { getIcon } = useIcons();
  const getNavigationMenuTabLabel = useGetNavigationMenuTabLabel();
  const { switchNavigationDrawerTab, switchToNavigationMenuTab } =
    useSwitchNavigationDrawerTab();
  const { createNavigationMenuTab } = useCreateNavigationMenuTab();

  const label = t`More`;
  const isActive =
    hiddenTabs.some((tab) => tab.id === activeTabId) ||
    (isSettingsInMenu && isSettingsActive);
  const attention =
    hiddenTabs
      .map((tab) => getTabAttention(tab.id))
      .find((tabAttention) => isDefined(tabAttention)) ?? null;

  return (
    <DropdownRoot dropdownId={MORE_TABS_DROPDOWN_ID} type="menu">
      <Dropdown.Trigger
        render={
          <MainNavigationDrawerTab
            Icon={IconDotsVertical}
            label={label}
            isActive={isActive}
            isExpanded={isExpanded}
            isDisabled={false}
            tooltip={label}
            shouldShowTooltip={shouldShowTooltip}
            isLabelHidden={isLabelHidden}
            onClick={() => {}}
            iconAccessory={
              isDefined(attention) && (
                <StyledNavigationDrawerAttentionDot
                  data-attention={attention}
                  aria-hidden="true"
                />
              )
            }
          />
        }
      />
      <DropdownContent
        side="top"
        align="start"
        width={GenericDropdownContentWidth.Medium}
        aria-label={t`More tabs`}
      >
        <Dropdown.Section>
          {hiddenTabs.map((tab) => (
            <Dropdown.OptionItem
              key={tab.id}
              startIcon={
                <SelectOptionIcon
                  Icon={getIcon(tab.icon ?? NAVIGATION_MENU_TAB_ICON_DEFAULT)}
                />
              }
              selected={tab.id === activeTabId}
              onSelect={() => switchToNavigationMenuTab(tab.id)}
            >
              {getNavigationMenuTabLabel(tab)}
            </Dropdown.OptionItem>
          ))}
          {isSettingsInMenu && (
            <Dropdown.OptionItem
              startIcon={<SelectOptionIcon Icon={IconSettings} />}
              selected={isSettingsActive}
              onSelect={() =>
                switchNavigationDrawerTab(NAVIGATION_DRAWER_TABS.SETTINGS)
              }
            >
              {t`Settings`}
            </Dropdown.OptionItem>
          )}
          {isAddTabInMenu && (
            <Dropdown.OptionItem
              startIcon={<SelectOptionIcon Icon={IconPlus} />}
              onSelect={createNavigationMenuTab}
            >
              {t`Add tab`}
            </Dropdown.OptionItem>
          )}
        </Dropdown.Section>
      </DropdownContent>
    </DropdownRoot>
  );
};
