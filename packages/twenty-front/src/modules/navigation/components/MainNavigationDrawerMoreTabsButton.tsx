import { useLingui } from '@lingui/react/macro';
import { useCallback, useState } from 'react';
import {
  getLoudestInboxAttentionLevel,
  INBOX_ATTENTION_LEVEL,
  type InboxAttentionLevel,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconChevronUp, IconPlus, IconSettings } from 'twenty-ui/icon';

import { type NamedNavigationMenuItem } from '@/navigation-menu-item/common/types/NamedNavigationMenuItem';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { navigationMenuItemIdToRenameState } from '@/navigation-menu-item/common/states/navigationMenuItemIdToRenameState';
import { isNavigationMenuTabDraggingState } from '@/navigation-menu-item/common/states/isNavigationMenuTabDraggingState';
import { MainNavigationDrawerMoreTabsMenuItem } from '@/navigation/components/MainNavigationDrawerMoreTabsMenuItem';
import { MainNavigationDrawerMoreTabsOpenEffect } from '@/navigation/components/MainNavigationDrawerMoreTabsOpenEffect';
import { MainNavigationDrawerMoreTabsDropTarget } from '@/navigation/components/MainNavigationDrawerMoreTabsDropTarget';
import { MainNavigationDrawerRestoreTabOptions } from '@/navigation/components/MainNavigationDrawerRestoreTabOptions';
import { MainNavigationDrawerSortableTab } from '@/navigation/components/MainNavigationDrawerSortableTab';
import { MainNavigationDrawerTab } from '@/navigation/components/MainNavigationDrawerTab';
import { NAVIGATION_DRAWER_MORE_TABS_DROPDOWN_ID } from '@/navigation/constants/NavigationDrawerMoreTabsDropdownId';
import { StyledNavigationDrawerAttentionDot } from '@/navigation/components/StyledNavigationDrawerAttentionDot';
import { useCreateNavigationMenuTab } from '@/navigation/hooks/useCreateNavigationMenuTab';
import { useSwitchNavigationDrawerTab } from '@/navigation/hooks/useSwitchNavigationDrawerTab';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';
import { NAVIGATION_DRAWER_TABS } from '@/ui/navigation/states/navigationDrawerTabs';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type MainNavigationDrawerMoreTabsButtonProps = {
  hiddenTabs: Pick<NamedNavigationMenuItem, 'id' | 'name' | 'icon'>[];
  firstHiddenTabIndex: number;
  activeTabId: string | null;
  isSettingsInMenu: boolean;
  isSettingsActive: boolean;
  isAddTabInMenu: boolean;
  isExpanded: boolean;
  shouldShowTooltip: boolean;
  isLabelHidden: boolean;
  getTabAttentionLevel: (tabId: string) => InboxAttentionLevel;
};

export const MainNavigationDrawerMoreTabsButton = ({
  hiddenTabs,
  firstHiddenTabIndex,
  activeTabId,
  isSettingsInMenu,
  isSettingsActive,
  isAddTabInMenu,
  isExpanded,
  shouldShowTooltip,
  isLabelHidden,
  getTabAttentionLevel,
}: MainNavigationDrawerMoreTabsButtonProps) => {
  const { t } = useLingui();
  const { switchNavigationDrawerTab, switchToNavigationMenuTab } =
    useSwitchNavigationDrawerTab();
  const { createNavigationMenuTab } = useCreateNavigationMenuTab();

  const isNavigationMenuTabDragging = useAtomStateValue(
    isNavigationMenuTabDraggingState,
  );
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );

  const navigationMenuItemIdToRename = useAtomStateValue(
    navigationMenuItemIdToRenameState,
  );
  const isRenamedTabHidden = hiddenTabs.some(
    (tab) => tab.id === navigationMenuItemIdToRename,
  );
  const [isOpenedToRenameTab, setIsOpenedToRenameTab] = useState(false);
  const markOpenedToRenameTab = useCallback(
    () => setIsOpenedToRenameTab(true),
    [],
  );

  const label = t`More`;
  const hasTabItems = hiddenTabs.length > 0 || isSettingsInMenu;
  const isActive =
    hiddenTabs.some((tab) => tab.id === activeTabId) ||
    (isSettingsInMenu && isSettingsActive);
  const attentionLevel = getLoudestInboxAttentionLevel(
    hiddenTabs.map((tab) => getTabAttentionLevel(tab.id)),
  );

  return (
    <DropdownRoot
      dropdownId={NAVIGATION_DRAWER_MORE_TABS_DROPDOWN_ID}
      type="menu"
      onOpenChange={(open) => {
        if (!open) {
          setIsOpenedToRenameTab(false);
        }
      }}
      onInteractOutside={(event) => {
        const isTabBarTabPress = isDefined(
          event.target?.closest('[data-navigation-menu-tab-sortable]'),
        );

        if (isNavigationMenuTabDragging || isTabBarTabPress) {
          event.preventDefault();
        }
      }}
      onEscapeKeyDown={(event) => {
        if (isNavigationMenuTabDragging) {
          event.preventDefault();
        }
      }}
    >
      {isLayoutCustomizationModeEnabled && isRenamedTabHidden && (
        <MainNavigationDrawerMoreTabsOpenEffect
          onOpen={markOpenedToRenameTab}
        />
      )}
      <MainNavigationDrawerMoreTabsDropTarget>
        <Dropdown.Trigger
          render={
            <MainNavigationDrawerTab
              data-navigation-drawer-tab-key="more"
              Icon={IconChevronUp}
              label={label}
              isActive={isActive}
              isExpanded={isExpanded}
              isDisabled={false}
              tooltip={label}
              shouldShowTooltip={shouldShowTooltip}
              isLabelHidden={isLabelHidden}
              onClick={() => {}}
              iconAccessory={
                attentionLevel !== INBOX_ATTENTION_LEVEL.NONE && (
                  <StyledNavigationDrawerAttentionDot
                    data-attention-level={attentionLevel}
                    aria-hidden="true"
                  />
                )
              }
            />
          }
        />
      </MainNavigationDrawerMoreTabsDropTarget>
      <DropdownContent
        side="top"
        align="start"
        width={GenericDropdownContentWidth.Medium}
        initialFocus={isOpenedToRenameTab ? false : undefined}
        aria-label={t`More tabs`}
      >
        {isAddTabInMenu && (
          <>
            <Dropdown.Section>
              <Dropdown.OptionItem
                startIcon={<SelectOptionIcon Icon={IconPlus} />}
                closeOnSelect={false}
                onSelect={createNavigationMenuTab}
              >
                {t`Add tab`}
              </Dropdown.OptionItem>
              <MainNavigationDrawerRestoreTabOptions />
            </Dropdown.Section>
            {hasTabItems && <Dropdown.Separator />}
          </>
        )}
        {hasTabItems && (
          <Dropdown.Section>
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
            {hiddenTabs
              .map((tab, index) => (
                <MainNavigationDrawerSortableTab
                  key={tab.id}
                  tabId={tab.id}
                  index={firstHiddenTabIndex + index}
                  isLastInGroup={index === hiddenTabs.length - 1}
                  isInMoreMenu
                >
                  <MainNavigationDrawerMoreTabsMenuItem
                    tab={tab}
                    isSelected={tab.id === activeTabId}
                    isDragging={isNavigationMenuTabDragging}
                    onSelect={() => switchToNavigationMenuTab(tab.id)}
                    isEditable={isLayoutCustomizationModeEnabled}
                  />
                </MainNavigationDrawerSortableTab>
              ))
              .reverse()}
          </Dropdown.Section>
        )}
      </DropdownContent>
    </DropdownRoot>
  );
};
