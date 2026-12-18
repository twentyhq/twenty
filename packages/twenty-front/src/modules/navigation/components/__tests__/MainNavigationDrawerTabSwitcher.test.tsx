import { type MockedResponse } from '@apollo/client/testing';
import { MockedProvider } from '@apollo/client/testing/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import { type ReactNode } from 'react';
import userEvent from '@testing-library/user-event';
import { IconComment, IconHome, IconSettings } from 'twenty-ui/icon';
import { ToastProvider } from 'twenty-ui/components/feedback';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { navigationMenuItemsDraftState } from '@/navigation-menu-item/common/states/navigationMenuItemsDraftState';
import { selectedNavigationMenuItemIdInEditModeState } from '@/navigation-menu-item/common/states/selectedNavigationMenuItemIdInEditModeState';
import { useActiveNavigationMenuTab } from '@/navigation-menu-item/display/hooks/useActiveNavigationMenuTab';
import { useWorkspaceNavigationMenuContainers } from '@/navigation-menu-item/display/hooks/useWorkspaceNavigationMenuContainers';
import { MainNavigationDrawerTabSwitcher } from '@/navigation/components/MainNavigationDrawerTabSwitcher';
import { useActiveNavigationDrawerTab } from '@/navigation/hooks/useActiveNavigationDrawerTab';
import { useIsNavigationDrawerContentExpanded } from '@/ui/navigation/navigation-drawer/hooks/useIsNavigationDrawerContentExpanded';
import { useNavigationDrawerTabs } from '@/navigation/hooks/useNavigationDrawerTabs';
import { useSwitchNavigationDrawerTab } from '@/navigation/hooks/useSwitchNavigationDrawerTab';
import { NAVIGATION_DRAWER_TABS } from '@/ui/navigation/states/navigationDrawerTabs';
import { STANDARD_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIERS } from 'twenty-shared/metadata';
import { NavigationMenuItemType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type NamedNavigationMenuItem } from '@/navigation-menu-item/common/types/NamedNavigationMenuItem';
import { type InboxAttentionCount } from '@/inbox/types/InboxAttentionCount';
import { type useNavigationMenuChatAttention } from '@/navigation-menu-item/display/hooks/useNavigationMenuChatAttention';
import {
  GetInboxAttentionDocument,
  InboxAttentionLevel,
  PermissionFlagType,
  ResetNavigationMenuHomeToDefaultDocument,
} from '~/generated-metadata/graphql';
import { mockedUserData } from '~/testing/mock-data/users';

jest.mock('@/navigation/hooks/useActiveNavigationDrawerTab');
jest.mock(
  '@/ui/navigation/navigation-drawer/hooks/useIsNavigationDrawerContentExpanded',
);
jest.mock('@/navigation/hooks/useNavigationDrawerTabs');
jest.mock('@/navigation/hooks/useSwitchNavigationDrawerTab');
jest.mock(
  '@/navigation-menu-item/display/hooks/useWorkspaceNavigationMenuContainers',
);
jest.mock('@/navigation-menu-item/display/hooks/useActiveNavigationMenuTab');
jest.mock(
  '@/navigation-menu-item/edit/hooks/useNavigationMenuItemEditController',
  () => ({
    useNavigationMenuItemEditController: () => ({ createItem: jest.fn() }),
  }),
);

jest.mock('@/navigation/components/MainNavigationDrawerSortableTab', () => ({
  MainNavigationDrawerSortableTab: ({ children }: { children: ReactNode }) =>
    children,
}));

jest.mock('@/navigation/components/MainNavigationDrawerTabReorder', () => ({
  MainNavigationDrawerTabReorder: () => null,
}));
jest.mock(
  '@/navigation/animation/components/MainNavigationDrawerTabReflowEffect',
  () => ({
    MainNavigationDrawerTabReflowEffect: () => null,
  }),
);

jest.mock('@/navigation/hooks/useCanCustomizeSidebar', () => ({
  useCanCustomizeSidebar: () => mockCanCustomizeSidebar,
}));

const mockEnterLayoutCustomizationMode = jest.fn();

jest.mock(
  '@/layout-customization/hooks/useEnterLayoutCustomizationMode',
  () => ({
    useEnterLayoutCustomizationMode: () => ({
      enterLayoutCustomizationMode: mockEnterLayoutCustomizationMode,
    }),
  }),
);

let mockIsInboxEnabled = true;
let mockCanCustomizeSidebar = true;
let mockChatAttention: ReturnType<
  typeof useNavigationMenuChatAttention
> | null = null;

jest.mock(
  '@/navigation-menu-item/display/hooks/useNavigationMenuChatAttention',
  () => {
    const actualModule = jest.requireActual(
      '@/navigation-menu-item/display/hooks/useNavigationMenuChatAttention',
    );

    return {
      useNavigationMenuChatAttention: () =>
        mockChatAttention ?? actualModule.useNavigationMenuChatAttention(),
    };
  },
);

jest.mock('@/workspace/hooks/useIsFeatureEnabled', () => ({
  useIsFeatureEnabled: () => mockIsInboxEnabled,
}));

jest.mock('twenty-ui/utilities', () => ({
  ...jest.requireActual('twenty-ui/utilities'),
  useIsMobile: () => false,
}));

const mockSwitchNavigationDrawerTab = jest.fn();
const mockSwitchToNavigationMenuTab = jest.fn();

const salesTab: NamedNavigationMenuItem = {
  id: 'sales-tab-id',
  type: NavigationMenuItemType.TAB,
  name: 'Sales',
  icon: 'IconBriefcase',
  position: 0,
  isActive: true,
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
};

const NO_INBOX_ATTENTION: InboxAttentionCount = {
  count: 0,
  level: InboxAttentionLevel.NONE,
};

const buildInboxAttentionMock = (total: InboxAttentionCount) => ({
  request: { query: GetInboxAttentionDocument },
  delay: 0,
  result: {
    data: {
      inboxAttention: {
        __typename: 'InboxAttention' as const,
        total: { __typename: 'InboxAttentionCount' as const, ...total },
        triage: { __typename: 'InboxAttentionCount' as const, ...total },
        channels: [],
        directMessages: [],
        threads: [],
        triageCounts: {
          __typename: 'InboxTriageCounts' as const,
          openCount: 0,
          needsInputCount: 0,
          mentionedCount: 0,
          assignedToMeCount: 0,
          assignedCount: 0,
          unassignedCount: 0,
        },
      },
    },
  },
});

const renderTabSwitcher = ({
  isLayoutCustomizationModeEnabled = false,
  inboxAttention = NO_INBOX_ATTENTION,
  isPinnedToBottom = false,
  navigationMenuItems,
  mocks = [],
}: {
  isLayoutCustomizationModeEnabled?: boolean;
  inboxAttention?: InboxAttentionCount;
  isPinnedToBottom?: boolean;
  navigationMenuItems?: NamedNavigationMenuItem[];
  mocks?: MockedResponse[];
} = {}) => {
  const store = createStore();

  if (isDefined(navigationMenuItems)) {
    store.set(metadataStoreState.atomFamily('navigationMenuItems'), {
      current: navigationMenuItems,
      draft: [],
      status: 'up-to-date',
    });
    store.set(navigationMenuItemsDraftState.atom, []);
  }

  store.set(
    isLayoutCustomizationModeEnabledState.atom,
    isLayoutCustomizationModeEnabled,
  );
  store.set(currentUserWorkspaceState.atom, {
    ...mockedUserData.currentUserWorkspace,
    permissionFlags: [PermissionFlagType.AI],
  });

  render(
    <I18nProvider i18n={i18n}>
      <JotaiProvider store={store}>
        <MockedProvider
          mocks={[buildInboxAttentionMock(inboxAttention), ...mocks]}
        >
          <ToastProvider>
            <MainNavigationDrawerTabSwitcher
              isPinnedToBottom={isPinnedToBottom}
            />
          </ToastProvider>
        </MockedProvider>
      </JotaiProvider>
    </I18nProvider>,
  );

  return { store };
};

const waitForInboxAttention = () =>
  act(() => new Promise((resolve) => setTimeout(resolve, 0)));

describe('MainNavigationDrawerTabSwitcher', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIsInboxEnabled = true;
    mockCanCustomizeSidebar = true;
    mockChatAttention = null;

    jest.mocked(useNavigationDrawerTabs).mockReturnValue([
      {
        Icon: IconHome,
        label: 'Home',
        tab: NAVIGATION_DRAWER_TABS.NAVIGATION_MENU,
      },
      {
        Icon: IconComment,
        label: 'AI',
        tab: NAVIGATION_DRAWER_TABS.AI_CHAT_HISTORY,
      },
      {
        Icon: IconSettings,
        label: 'Settings',
        tab: NAVIGATION_DRAWER_TABS.SETTINGS,
      },
    ]);
    jest
      .mocked(useActiveNavigationDrawerTab)
      .mockReturnValue(NAVIGATION_DRAWER_TABS.NAVIGATION_MENU);
    jest.mocked(useSwitchNavigationDrawerTab).mockReturnValue({
      closeSettings: jest.fn(),
      switchNavigationDrawerTab: mockSwitchNavigationDrawerTab,
      switchToNavigationMenu: jest.fn(),
      switchToNavigationMenuTab: mockSwitchToNavigationMenuTab,
    });
    jest.mocked(useWorkspaceNavigationMenuContainers).mockReturnValue([]);
    jest.mocked(useActiveNavigationMenuTab).mockReturnValue(null);
    jest.mocked(useIsNavigationDrawerContentExpanded).mockReturnValue(true);
  });

  it('switches tab from the collapsed icon rail', async () => {
    jest.mocked(useIsNavigationDrawerContentExpanded).mockReturnValue(false);

    renderTabSwitcher();

    await userEvent.click(screen.getByRole('button', { name: 'AI' }));

    expect(mockSwitchNavigationDrawerTab).toHaveBeenCalledTimes(1);
    expect(mockSwitchNavigationDrawerTab).toHaveBeenCalledWith(
      NAVIGATION_DRAWER_TABS.AI_CHAT_HISTORY,
    );
  });

  it('switches tab from the expanded row', async () => {
    renderTabSwitcher();

    await userEvent.click(screen.getByRole('button', { name: 'Settings' }));

    expect(mockSwitchNavigationDrawerTab).toHaveBeenCalledTimes(1);
    expect(mockSwitchNavigationDrawerTab).toHaveBeenCalledWith(
      NAVIGATION_DRAWER_TABS.SETTINGS,
    );
  });

  it('hides Settings while editing the layout', () => {
    renderTabSwitcher({ isLayoutCustomizationModeEnabled: true });

    expect(
      screen.queryByRole('button', { name: 'Settings' }),
    ).not.toBeInTheDocument();
  });

  it.each([
    [true, 'AI', NAVIGATION_DRAWER_TABS.AI_CHAT_HISTORY],
    [false, 'AI', NAVIGATION_DRAWER_TABS.AI_CHAT_HISTORY],
  ] as const)(
    'disables navigation while editing layout with expanded=%s and tab=%s and restores it afterward',
    async (isExpanded, label, drawerTab) => {
      jest
        .mocked(useIsNavigationDrawerContentExpanded)
        .mockReturnValue(isExpanded);
      const { store } = renderTabSwitcher({
        isLayoutCustomizationModeEnabled: true,
      });
      const settingsButton = screen.getByRole('button', { name: label });

      expect(settingsButton).toHaveAttribute('aria-disabled', 'true');
      expect(screen.getByRole('button', { name: 'Home' })).toBeEnabled();
      expect(screen.getByRole('button', { name: 'Home' })).toHaveAttribute(
        'aria-disabled',
        'false',
      );

      await userEvent.click(settingsButton);
      expect(settingsButton).toHaveFocus();
      await userEvent.keyboard('{Enter} ');

      expect(mockSwitchNavigationDrawerTab).not.toHaveBeenCalled();

      act(() => {
        store.set(isLayoutCustomizationModeEnabledState.atom, false);
      });

      expect(settingsButton).toHaveAttribute('aria-disabled', 'false');
      await userEvent.click(settingsButton);

      expect(mockSwitchNavigationDrawerTab).toHaveBeenCalledTimes(1);
      expect(mockSwitchNavigationDrawerTab).toHaveBeenCalledWith(drawerTab);
    },
  );

  it.each([
    [InboxAttentionLevel.RED, 'AI, needs your attention', 'red'],
    [InboxAttentionLevel.GRAY, 'AI, has updates', 'tertiary'],
  ] as const)(
    'labels and counts the inbox by its %s attention',
    async (level, expectedName, expectedBadgeColor) => {
      renderTabSwitcher({ inboxAttention: { count: 3, level } });

      const inboxButton = await screen.findByRole('button', {
        name: expectedName,
      });

      expect(within(inboxButton).getByText('3')).toHaveAttribute(
        'data-badge-color',
        expectedBadgeColor,
      );
    },
  );

  it('does not mark the inbox when nothing needs attention', async () => {
    renderTabSwitcher();
    await waitForInboxAttention();

    expect(screen.getByRole('button', { name: 'AI' })).toBeInTheDocument();
  });

  it('does not mark the inbox while the inbox feature flag is off', async () => {
    mockIsInboxEnabled = false;
    renderTabSwitcher({
      inboxAttention: { count: 1, level: InboxAttentionLevel.RED },
    });
    await waitForInboxAttention();

    expect(screen.getByRole('button', { name: 'AI' })).toBeInTheDocument();
  });

  it('does not mark the inbox while it is open', async () => {
    jest
      .mocked(useActiveNavigationDrawerTab)
      .mockReturnValue(NAVIGATION_DRAWER_TABS.AI_CHAT_HISTORY);
    renderTabSwitcher({
      inboxAttention: { count: 1, level: InboxAttentionLevel.RED },
    });
    await waitForInboxAttention();

    expect(screen.getByRole('button', { name: 'AI' })).toBeInTheDocument();
  });

  it('renders nothing when no tab is available', () => {
    jest.mocked(useNavigationDrawerTabs).mockReturnValue([]);

    renderTabSwitcher();

    expect(
      screen.queryByRole('group', { name: 'Navigation modes' }),
    ).not.toBeInTheDocument();
  });

  it('hides the bottom tabs when only one tab is visible outside edit mode', () => {
    jest.mocked(useNavigationDrawerTabs).mockReturnValue([
      {
        Icon: IconHome,
        label: 'Home',
        tab: NAVIGATION_DRAWER_TABS.NAVIGATION_MENU,
      },
    ]);

    renderTabSwitcher({ isPinnedToBottom: true });

    expect(
      screen.queryByRole('group', { name: 'Navigation modes' }),
    ).not.toBeInTheDocument();
  });

  it('keeps the bottom tabs when only one tab is visible in edit mode', () => {
    jest.mocked(useNavigationDrawerTabs).mockReturnValue([
      {
        Icon: IconHome,
        label: 'Home',
        tab: NAVIGATION_DRAWER_TABS.NAVIGATION_MENU,
      },
    ]);

    renderTabSwitcher({
      isPinnedToBottom: true,
      isLayoutCustomizationModeEnabled: true,
    });

    expect(
      screen.getByRole('group', { name: 'Navigation modes' }),
    ).toBeInTheDocument();
  });

  it('keeps the bottom tabs when a sidebar tab is visible next to Home', () => {
    jest.mocked(useNavigationDrawerTabs).mockReturnValue([
      {
        Icon: IconHome,
        label: 'Home',
        tab: NAVIGATION_DRAWER_TABS.NAVIGATION_MENU,
      },
    ]);
    jest
      .mocked(useWorkspaceNavigationMenuContainers)
      .mockReturnValue([salesTab]);

    renderTabSwitcher({ isPinnedToBottom: true });

    expect(
      screen.getByRole('group', { name: 'Navigation modes' }),
    ).toBeInTheDocument();
  });

  it('opens a sidebar tab from its button', async () => {
    jest
      .mocked(useWorkspaceNavigationMenuContainers)
      .mockReturnValue([salesTab]);

    renderTabSwitcher();

    await userEvent.click(screen.getByRole('button', { name: 'Sales' }));

    expect(mockSwitchToNavigationMenuTab).toHaveBeenCalledTimes(1);
    expect(mockSwitchToNavigationMenuTab).toHaveBeenCalledWith('sales-tab-id');
    expect(mockSwitchNavigationDrawerTab).not.toHaveBeenCalled();
  });

  it('opens a sidebar tab and its menu on right-click in edit mode', async () => {
    jest
      .mocked(useWorkspaceNavigationMenuContainers)
      .mockReturnValue([salesTab]);

    renderTabSwitcher({ isLayoutCustomizationModeEnabled: true });

    await userEvent.pointer({
      keys: '[MouseRight]',
      target: screen.getByLabelText('Sales'),
    });

    expect(mockSwitchToNavigationMenuTab).toHaveBeenCalledWith('sales-tab-id');
    expect(await screen.findByText('Delete tab')).toBeInTheDocument();
  });

  it('brings a deleted tab back with its sections from the add tab menu', async () => {
    const deletedChatsTab = {
      ...salesTab,
      id: 'chats-tab-id',
      name: 'Chats',
      icon: 'IconMessage',
      isActive: false,
    };
    const chatsSection = {
      ...salesTab,
      id: 'chats-section-id',
      type: NavigationMenuItemType.SECTION,
      name: 'Channels',
      parentId: deletedChatsTab.id,
    };
    const { store } = renderTabSwitcher({
      isLayoutCustomizationModeEnabled: true,
      navigationMenuItems: [deletedChatsTab, chatsSection],
    });

    await userEvent.click(screen.getByRole('button', { name: 'Add tab' }));

    expect(
      await screen.findByRole('menuitem', { name: 'New tab' }),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole('menuitem', { name: 'Chats' }));

    await waitFor(() =>
      expect(store.get(navigationMenuItemsDraftState.atom)).toEqual([
        expect.objectContaining({ id: deletedChatsTab.id, isActive: true }),
        expect.objectContaining({ id: chatsSection.id }),
      ]),
    );
  });

  it('keeps the add tab button a plain button when no tab is deleted', async () => {
    renderTabSwitcher({
      isLayoutCustomizationModeEnabled: true,
      navigationMenuItems: [],
    });

    expect(screen.getByRole('button', { name: 'Add tab' })).not.toHaveAttribute(
      'aria-haspopup',
    );
  });

  it('resets Home from its tab menu in edit mode', async () => {
    const hiddenSection = {
      ...salesTab,
      id: 'hidden-section-id',
      type: NavigationMenuItemType.SECTION,
      name: 'Workspace',
      isActive: false,
    };
    const restoredSection = {
      __typename: 'NavigationMenuItem' as const,
      ...hiddenSection,
      isActive: true,
    };
    const { store } = renderTabSwitcher({
      isLayoutCustomizationModeEnabled: true,
      navigationMenuItems: [hiddenSection],
      mocks: [
        {
          request: { query: ResetNavigationMenuHomeToDefaultDocument },
          result: {
            data: { resetNavigationMenuHomeToDefault: [restoredSection] },
          },
        },
      ],
    });

    await userEvent.click(screen.getByRole('button', { name: 'Home' }));
    await userEvent.click(await screen.findByText('Reset Home'));

    expect(
      await screen.findByText('Reset Home to default'),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));

    await waitFor(() =>
      expect(store.get(navigationMenuItemsDraftState.atom)).toEqual([
        expect.objectContaining({ id: hiddenSection.id, isActive: true }),
      ]),
    );
  });

  it('shows the current Home name in its tab menu in edit mode', async () => {
    const homeTab = {
      ...salesTab,
      id: 'home-tab-id',
      universalIdentifier:
        STANDARD_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIERS.homeTab
          .universalIdentifier,
      name: 'Home base',
      icon: 'IconHome',
    };
    const { store } = renderTabSwitcher({
      isLayoutCustomizationModeEnabled: true,
      navigationMenuItems: [homeTab],
    });

    act(() => store.set(navigationMenuItemsDraftState.atom, [homeTab]));

    await userEvent.click(screen.getByRole('button', { name: 'Home' }));

    expect(await screen.findByLabelText('Tab name')).toHaveValue('Home base');
  });

  it('opens Home and its menu on right-click in edit mode', async () => {
    jest
      .mocked(useWorkspaceNavigationMenuContainers)
      .mockReturnValue([salesTab]);
    jest.mocked(useActiveNavigationMenuTab).mockReturnValue(salesTab);

    renderTabSwitcher({ isLayoutCustomizationModeEnabled: true });

    await userEvent.pointer({
      keys: '[MouseRight]',
      target: screen.getByRole('button', { name: 'Home' }),
    });

    expect(mockSwitchNavigationDrawerTab).toHaveBeenCalledWith(
      NAVIGATION_DRAWER_TABS.NAVIGATION_MENU,
    );
    expect(await screen.findByText('Reset Home')).toBeInTheDocument();
  });

  it('explains in edit mode that Home is a standard tab', async () => {
    renderTabSwitcher({ isLayoutCustomizationModeEnabled: true });

    await userEvent.hover(screen.getByRole('button', { name: 'Home' }));

    expect(await screen.findByText('Standard tab')).toBeInTheDocument();
    expect(
      screen.getByText("Customizable, but can't be deleted or reordered"),
    ).toBeInTheDocument();
  });

  it('keeps the Home tab without a menu outside edit mode', async () => {
    renderTabSwitcher();

    await userEvent.click(screen.getByRole('button', { name: 'Home' }));

    expect(screen.queryByText('Reset Home')).not.toBeInTheDocument();
  });

  it('offers Customize tab on right-click of a sidebar tab outside edit mode', async () => {
    jest
      .mocked(useWorkspaceNavigationMenuContainers)
      .mockReturnValue([salesTab]);

    const { store } = renderTabSwitcher();

    mockEnterLayoutCustomizationMode.mockImplementationOnce(() => {
      store.set(isLayoutCustomizationModeEnabledState.atom, true);
      return true;
    });

    await userEvent.pointer({
      keys: '[MouseRight]',
      target: screen.getByLabelText('Sales'),
    });

    expect(mockSwitchToNavigationMenuTab).not.toHaveBeenCalled();

    await userEvent.click(await screen.findByText('Customize tab'));

    expect(await screen.findByText('Delete tab')).toBeInTheDocument();
    expect(mockSwitchToNavigationMenuTab).toHaveBeenCalledWith('sales-tab-id');
  });

  it('offers Customize tab on right-click of Home outside edit mode', async () => {
    const homeTab = {
      ...salesTab,
      id: 'home-tab-id',
      universalIdentifier:
        STANDARD_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIERS.homeTab
          .universalIdentifier,
      name: 'Home',
      icon: 'IconHome',
    };
    const { store } = renderTabSwitcher({ navigationMenuItems: [homeTab] });

    mockEnterLayoutCustomizationMode.mockImplementationOnce(() => {
      store.set(navigationMenuItemsDraftState.atom, [homeTab]);
      store.set(isLayoutCustomizationModeEnabledState.atom, true);
      return true;
    });

    await userEvent.pointer({
      keys: '[MouseRight]',
      target: screen.getByRole('button', { name: 'Home' }),
    });
    await userEvent.click(await screen.findByText('Customize tab'));

    expect(await screen.findByText('Reset Home')).toBeInTheDocument();
  });

  it('leaves the right-click of tabs alone when the sidebar cannot be customized', async () => {
    mockCanCustomizeSidebar = false;
    jest
      .mocked(useWorkspaceNavigationMenuContainers)
      .mockReturnValue([salesTab]);

    renderTabSwitcher();

    await userEvent.pointer({
      keys: '[MouseRight]',
      target: screen.getByLabelText('Sales'),
    });

    expect(screen.queryByText('Customize tab')).not.toBeInTheDocument();
  });

  it('opens the Customize tab menu when the active sidebar tab is clicked again', async () => {
    jest
      .mocked(useWorkspaceNavigationMenuContainers)
      .mockReturnValue([salesTab]);
    jest.mocked(useActiveNavigationMenuTab).mockReturnValue(salesTab);

    renderTabSwitcher();

    await userEvent.click(screen.getByRole('button', { name: 'Sales' }));

    await userEvent.click(await screen.findByText('Customize tab'));

    expect(mockEnterLayoutCustomizationMode).toHaveBeenCalledTimes(1);
    expect(mockSwitchToNavigationMenuTab).not.toHaveBeenCalled();
  });

  it('opens the tab menu of the open tab once layout editing starts', async () => {
    jest
      .mocked(useWorkspaceNavigationMenuContainers)
      .mockReturnValue([salesTab]);
    jest.mocked(useActiveNavigationMenuTab).mockReturnValue(salesTab);

    const { store } = renderTabSwitcher();

    mockEnterLayoutCustomizationMode.mockImplementationOnce(() => {
      store.set(isLayoutCustomizationModeEnabledState.atom, true);
      return true;
    });

    await userEvent.click(screen.getByRole('button', { name: 'Sales' }));
    await userEvent.click(await screen.findByText('Customize tab'));

    expect(await screen.findByText('Delete tab')).toBeInTheDocument();
  });

  it('toggles the tab menu from the active sidebar tab button itself', async () => {
    jest
      .mocked(useWorkspaceNavigationMenuContainers)
      .mockReturnValue([salesTab]);
    jest.mocked(useActiveNavigationMenuTab).mockReturnValue(salesTab);

    renderTabSwitcher();

    const salesButton = screen.getByRole('button', { name: 'Sales' });

    expect(salesButton).toHaveAttribute('aria-haspopup', 'menu');

    await userEvent.click(salesButton);
    expect(salesButton).toHaveAttribute('aria-expanded', 'true');

    await userEvent.click(salesButton);
    expect(salesButton).toHaveAttribute('aria-expanded', 'false');
    expect(mockSwitchToNavigationMenuTab).not.toHaveBeenCalled();
  });

  it('reopens the active sidebar tab when the sidebar cannot be customized', async () => {
    mockCanCustomizeSidebar = false;
    jest
      .mocked(useWorkspaceNavigationMenuContainers)
      .mockReturnValue([salesTab]);
    jest.mocked(useActiveNavigationMenuTab).mockReturnValue(salesTab);

    renderTabSwitcher();

    await userEvent.click(screen.getByRole('button', { name: 'Sales' }));

    expect(mockSwitchToNavigationMenuTab).toHaveBeenCalledWith('sales-tab-id');
    expect(screen.queryByText('Customize tab')).not.toBeInTheDocument();
  });

  it('selects the active sidebar tab when its menu opens in edit mode', async () => {
    jest
      .mocked(useWorkspaceNavigationMenuContainers)
      .mockReturnValue([salesTab]);
    jest.mocked(useActiveNavigationMenuTab).mockReturnValue(salesTab);

    const { store } = renderTabSwitcher({
      isLayoutCustomizationModeEnabled: true,
    });

    await userEvent.click(screen.getByRole('button', { name: 'Sales' }));

    expect(await screen.findByText('Delete tab')).toBeInTheDocument();
    expect(store.get(selectedNavigationMenuItemIdInEditModeState.atom)).toBe(
      'sales-tab-id',
    );
    expect(mockSwitchToNavigationMenuTab).not.toHaveBeenCalled();
  });

  it('labels an unnamed sidebar tab "Tab"', () => {
    jest
      .mocked(useWorkspaceNavigationMenuContainers)
      .mockReturnValue([{ ...salesTab, name: '' }]);

    renderTabSwitcher();

    expect(screen.getByRole('button', { name: 'Tab' })).toBeInTheDocument();
  });

  it('marks the open sidebar tab as current instead of Home', () => {
    jest
      .mocked(useWorkspaceNavigationMenuContainers)
      .mockReturnValue([salesTab]);
    jest.mocked(useActiveNavigationMenuTab).mockReturnValue(salesTab);

    renderTabSwitcher();

    expect(screen.getByRole('button', { name: 'Sales' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Home' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it.each([
    [true, 'Sales'],
    [false, 'Sales, needs your attention'],
  ] as const)(
    'drops the attention from the open sidebar tab only while the drawer is expanded (expanded=%s)',
    (isExpanded, expectedName) => {
      jest
        .mocked(useIsNavigationDrawerContentExpanded)
        .mockReturnValue(isExpanded);
      jest
        .mocked(useWorkspaceNavigationMenuContainers)
        .mockReturnValue([salesTab]);
      jest.mocked(useActiveNavigationMenuTab).mockReturnValue(salesTab);
      mockChatAttention = {
        inboxAttention: { count: 1, level: InboxAttentionLevel.RED },
        hasRedChatAttention: true,
        getTabChatAttentionLevel: () => 'RED',
      };

      renderTabSwitcher();

      expect(
        screen.getByRole('button', { name: expectedName }),
      ).toHaveAttribute('aria-current', 'true');
    },
  );

  it.each([
    [false, 'auto'],
    [true, '0px'],
  ] as const)(
    'labels the active Home tab unless the row is pinned to the bottom (pinned=%s)',
    (isPinnedToBottom, expectedLabelWidth) => {
      renderTabSwitcher({ isPinnedToBottom });

      const homeButton = screen.getByRole('button', { name: 'Home' });

      expect(homeButton).toHaveAttribute('aria-current', 'true');
      expect(screen.getByText('Home')).toHaveStyle({
        width: expectedLabelWidth,
      });
    },
  );

  it('marks Home when a chat section sits at its top level', () => {
    jest
      .mocked(useWorkspaceNavigationMenuContainers)
      .mockReturnValue([salesTab]);
    jest.mocked(useActiveNavigationMenuTab).mockReturnValue(salesTab);
    mockChatAttention = {
      inboxAttention: { count: 1, level: InboxAttentionLevel.GRAY },
      hasRedChatAttention: false,
      getTabChatAttentionLevel: (tabId) => (tabId === null ? 'GRAY' : 'NONE'),
    };

    renderTabSwitcher();

    expect(
      screen.getByRole('button', { name: 'Home, has updates' }),
    ).toBeInTheDocument();
  });

  it.each([
    [true, 'Home'],
    [false, 'Home, has updates'],
  ] as const)(
    'drops the attention from open Home only while the drawer is expanded (expanded=%s)',
    (isExpanded, expectedName) => {
      jest
        .mocked(useIsNavigationDrawerContentExpanded)
        .mockReturnValue(isExpanded);
      mockChatAttention = {
        inboxAttention: { count: 1, level: InboxAttentionLevel.GRAY },
        hasRedChatAttention: false,
        getTabChatAttentionLevel: (tabId) => (tabId === null ? 'GRAY' : 'NONE'),
      };

      renderTabSwitcher();

      expect(
        screen.getByRole('button', { name: expectedName }),
      ).toBeInTheDocument();
    },
  );
});
