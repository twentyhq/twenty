import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconDotsVertical, IconPlus, IconSettings } from 'twenty-ui/icon';

import { type InboxChatAttention } from '@/inbox/types/InboxChatAttention';
import { type NamedNavigationMenuItem } from '@/navigation-menu-item/common/types/NamedNavigationMenuItem';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useGetNavigationMenuTabLabel } from '@/navigation-menu-item/display/hooks/useGetNavigationMenuTabLabel';
import { NavigationMenuTabMenuContent } from '@/navigation-menu-item/edit/components/NavigationMenuTabMenuContent';
import { isNavigationMenuTabDraggingState } from '@/navigation-menu-item/common/states/isNavigationMenuTabDraggingState';
import { MainNavigationDrawerMoreTabsMenuItem } from '@/navigation/components/MainNavigationDrawerMoreTabsMenuItem';
import { MainNavigationDrawerMoreTabsDropTarget } from '@/navigation/components/MainNavigationDrawerMoreTabsDropTarget';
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

const MORE_TABS_ROOT_PAGE_ID = 'root';
const MORE_TABS_EDIT_TAB_PAGE_ID = 'edit-tab';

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
  getTabAttention: (tabId: string) => InboxChatAttention | null;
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
  getTabAttention,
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
  const getNavigationMenuTabLabel = useGetNavigationMenuTabLabel();
  const [editedTabId, setEditedTabId] = useState<string | null>(null);
  const editedTab = hiddenTabs.find((tab) => tab.id === editedTabId);

  const label = t`More`;
  const hasTabItems = hiddenTabs.length > 0 || isSettingsInMenu;
  const isActive =
    hiddenTabs.some((tab) => tab.id === activeTabId) ||
    (isSettingsInMenu && isSettingsActive);
  const attention =
    hiddenTabs
      .map((tab) => getTabAttention(tab.id))
      .find((tabAttention) => isDefined(tabAttention)) ?? null;

  return (
    <DropdownRoot
      dropdownId={NAVIGATION_DRAWER_MORE_TABS_DROPDOWN_ID}
      type="menu"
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
      <MainNavigationDrawerMoreTabsDropTarget>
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
      </MainNavigationDrawerMoreTabsDropTarget>
      <DropdownContent
        side="top"
        align="start"
        width={GenericDropdownContentWidth.Medium}
        aria-label={t`More tabs`}
      >
        <Dropdown.Page id={MORE_TABS_ROOT_PAGE_ID}>
          {hasTabItems && (
            <Dropdown.Section>
              {hiddenTabs.map((tab, index) => (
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
                    onEdit={
                      isLayoutCustomizationModeEnabled
                        ? () => setEditedTabId(tab.id)
                        : undefined
                    }
                    editPageId={MORE_TABS_EDIT_TAB_PAGE_ID}
                  />
                </MainNavigationDrawerSortableTab>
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
            </Dropdown.Section>
          )}
          {isAddTabInMenu && (
            <>
              {hasTabItems && <Dropdown.Separator />}
              <Dropdown.Section>
                <Dropdown.OptionItem
                  startIcon={<SelectOptionIcon Icon={IconPlus} />}
                  onSelect={createNavigationMenuTab}
                >
                  {t`Add tab`}
                </Dropdown.OptionItem>
              </Dropdown.Section>
            </>
          )}
        </Dropdown.Page>
        <Dropdown.Page id={MORE_TABS_EDIT_TAB_PAGE_ID}>
          {isDefined(editedTab) && (
            <>
              <Dropdown.Back>
                {getNavigationMenuTabLabel(editedTab)}
              </Dropdown.Back>
              <NavigationMenuTabMenuContent
                key={editedTab.id}
                tab={editedTab}
              />
            </>
          )}
        </Dropdown.Page>
      </DropdownContent>
    </DropdownRoot>
  );
};
