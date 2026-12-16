import { useIsHomeNavigationMenuTabHidden } from '@/navigation-menu-item/display/hooks/useIsHomeNavigationMenuTabHidden';
import { useHomeNavigationMenuTab } from '@/navigation-menu-item/display/hooks/useHomeNavigationMenuTab';
import { useSwitchToNewAiChatInInboxChannel } from '@/inbox/hooks/useSwitchToNewAiChatInInboxChannel';
import { useGetNavigationMenuTabDisplay } from '@/navigation-menu-item/display/hooks/useGetNavigationMenuTabDisplay';
import { currentNavigationMenuItemFolderIdFamilyState } from '@/navigation-menu-item/common/states/currentNavigationMenuItemFolderIdFamilyState';
import { currentNavigationMenuTabIdState } from '@/navigation-menu-item/common/states/currentNavigationMenuTabIdState';
import { getNavigationMenuTabFolderKey } from '@/navigation-menu-item/common/utils/getNavigationMenuTabFolderKey';
import { useActiveNavigationMenuTab } from '@/navigation-menu-item/display/hooks/useActiveNavigationMenuTab';
import { useGetNavigationMenuTabLabel } from '@/navigation-menu-item/display/hooks/useGetNavigationMenuTabLabel';
import { useGetNavigationMenuTabAttentionLabel } from '@/navigation-menu-item/display/hooks/useGetNavigationMenuTabAttentionLabel';
import { useNavigationMenuChatAttention } from '@/navigation-menu-item/display/hooks/useNavigationMenuChatAttention';
import { useWorkspaceNavigationMenuContainers } from '@/navigation-menu-item/display/hooks/useWorkspaceNavigationMenuContainers';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { useIsSettingsDrawer } from '@/navigation/hooks/useIsSettingsDrawer';
import { useIsSettingsPage } from '@/navigation/hooks/useIsSettingsPage';
import { currentMobileNavigationDrawerState } from '@/navigation/states/currentMobileNavigationDrawerState';
import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useOpenRecordsSearchPageInSidePanel } from '@/side-panel/hooks/useOpenRecordsSearchPageInSidePanel';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { isNavigationDrawerExpandedState } from '@/ui/navigation/states/isNavigationDrawerExpanded';
import { navigationDrawerActiveTabState } from '@/ui/navigation/states/navigationDrawerActiveTabState';
import { NAVIGATION_DRAWER_TABS } from '@/ui/navigation/states/navigationDrawerTabs';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  INBOX_ATTENTION_LEVEL,
  type InboxAttentionLevel,
} from 'twenty-shared/ai';
import { AppPath, NavigationMenuItemType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import {
  type IconComponent,
  IconMessageCirclePlus,
  IconSearch,
} from 'twenty-ui/icon';
import {
  FeatureFlagKey,
  PermissionFlagType,
} from '~/generated-metadata/graphql';
import { isInboxPath } from '~/utils/isInboxPath';

type MobileNavigationBarItemName =
  | 'home'
  | 'inbox'
  | 'search'
  | 'newAiChat'
  | `tab-${string}`;

type MobileNavigationBarItem = {
  name: MobileNavigationBarItemName;
  label: string;
  Icon: IconComponent;
  onClick: () => void;
  attentionLevel?: InboxAttentionLevel;
  hasDividerAfter?: boolean;
};

export const useMobileNavigationBarItems = (): {
  items: MobileNavigationBarItem[];
  activeItemName: MobileNavigationBarItemName | '';
} => {
  const { t } = useLingui();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { closeSidePanelMenu } = useSidePanelMenu();
  const { openRecordsSearchPage } = useOpenRecordsSearchPageInSidePanel();
  const { switchToNewAiChat } = useSwitchToNewAiChatInInboxChannel();
  const isSettingsPage = useIsSettingsPage();
  const isSettingsDrawer = useIsSettingsDrawer();
  const { alphaSortedActiveNonSystemObjectMetadataItems } =
    useFilteredObjectMetadataItems();
  const hasAiPermission = useHasPermissionFlag(PermissionFlagType.AI);
  const isAiChatInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );
  const getNavigationMenuTabDisplay = useGetNavigationMenuTabDisplay();
  const navigationMenuTabs = useWorkspaceNavigationMenuContainers({
    type: NavigationMenuItemType.TAB,
    containerId: null,
  });
  const activeNavigationMenuTab = useActiveNavigationMenuTab();
  const isHomeNavigationMenuTabHidden = useIsHomeNavigationMenuTabHidden();
  const { getTabChatAttentionLevel } = useNavigationMenuChatAttention();
  const getNavigationMenuTabAttentionLabel =
    useGetNavigationMenuTabAttentionLabel();
  const getNavigationMenuTabLabel = useGetNavigationMenuTabLabel();
  const { homeNavigationMenuTabLabel, HomeNavigationMenuTabIcon } =
    useHomeNavigationMenuTab();
  const setCurrentNavigationMenuTabId = useSetAtomState(
    currentNavigationMenuTabIdState,
  );
  const setNavigationDrawerActiveTab = useSetAtomState(
    navigationDrawerActiveTabState,
  );
  const store = useStore();

  const setContextStoreCurrentObjectMetadataItemId = useSetAtomComponentState(
    contextStoreCurrentObjectMetadataItemIdComponentState,
    MAIN_CONTEXT_STORE_INSTANCE_ID,
  );
  const setCurrentMobileNavigationDrawer = useSetAtomState(
    currentMobileNavigationDrawerState,
  );
  const setIsNavigationDrawerExpanded = useSetAtomState(
    isNavigationDrawerExpandedState,
  );

  // Expansion state is shared with the desktop drawer, so a tap outside settings must not collapse it.
  const closeSettingsDrawer = () => {
    if (!isSettingsDrawer) {
      return;
    }

    setCurrentMobileNavigationDrawer('main');
    setIsNavigationDrawerExpanded(false);
  };

  // Replace like desktop so going back doesn't land in the settings just left.
  const openHomePageOnTab = (tabId: string | null) => {
    closeSidePanelMenu();
    closeSettingsDrawer();

    const isReopeningCurrentTab =
      pathname === AppPath.Home &&
      store.get(navigationDrawerActiveTabState.atom) ===
        NAVIGATION_DRAWER_TABS.NAVIGATION_MENU &&
      (activeNavigationMenuTab?.id ?? null) === tabId;

    setNavigationDrawerActiveTab(NAVIGATION_DRAWER_TABS.NAVIGATION_MENU);
    setCurrentNavigationMenuTabId(tabId);

    if (isReopeningCurrentTab) {
      store.set(
        currentNavigationMenuItemFolderIdFamilyState.atomFamily(
          getNavigationMenuTabFolderKey(tabId),
        ),
        null,
      );
    }

    navigate(AppPath.Home, { replace: isSettingsDrawer });
  };

  const isOnInboxPage = isInboxPath(pathname);

  const getActiveItemName = (): MobileNavigationBarItemName | '' => {
    if (isOnInboxPage) {
      return 'inbox';
    }

    if (pathname !== AppPath.Home) {
      return '';
    }

    return isDefined(activeNavigationMenuTab)
      ? `tab-${activeNavigationMenuTab.id}`
      : 'home';
  };

  const activeItemName = getActiveItemName();
  const homeChatAttentionLevel =
    activeItemName === 'home'
      ? INBOX_ATTENTION_LEVEL.NONE
      : getTabChatAttentionLevel(null);

  const homeItem: MobileNavigationBarItem = {
    name: 'home',
    label: getNavigationMenuTabAttentionLabel({
      tabName: homeNavigationMenuTabLabel,
      attentionLevel: homeChatAttentionLevel,
    }),
    Icon: HomeNavigationMenuTabIcon,
    onClick: () => openHomePageOnTab(null),
    attentionLevel: homeChatAttentionLevel,
  };

  return {
    activeItemName,
    items: [
      ...(isHomeNavigationMenuTabHidden ? [] : [homeItem]),
      ...navigationMenuTabs.map((tab, index): MobileNavigationBarItem => {
        const attentionLevel =
          activeItemName === `tab-${tab.id}`
            ? INBOX_ATTENTION_LEVEL.NONE
            : getTabChatAttentionLevel(tab.id);

        return {
          name: `tab-${tab.id}`,
          label: getNavigationMenuTabAttentionLabel({
            tabName: getNavigationMenuTabLabel(tab),
            attentionLevel,
          }),
          Icon: getNavigationMenuTabDisplay(tab).Icon,
          onClick: () => openHomePageOnTab(tab.id),
          attentionLevel,
          hasDividerAfter: index === navigationMenuTabs.length - 1,
        };
      }),
      {
        name: 'search',
        label: t`Search`,
        Icon: IconSearch,
        onClick: () => {
          closeSidePanelMenu();
          closeSettingsDrawer();

          if (isSettingsPage) {
            const firstObjectMetadataItem =
              alphaSortedActiveNonSystemObjectMetadataItems[0];
            if (isDefined(firstObjectMetadataItem)) {
              setContextStoreCurrentObjectMetadataItemId(
                firstObjectMetadataItem.id,
              );
            }
          }

          openRecordsSearchPage();
        },
      },
      ...(hasAiPermission && !isAiChatInboxEnabled
        ? [
            {
              name: 'newAiChat' as const,
              label: t`New AI chat`,
              Icon: IconMessageCirclePlus,
              onClick: () => {
                closeSidePanelMenu();
                closeSettingsDrawer();
                switchToNewAiChat();
              },
            },
          ]
        : []),
    ],
  };
};
