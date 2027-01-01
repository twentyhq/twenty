import { MockedProvider } from '@apollo/client/testing/react';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { createStore, Provider } from 'jotai';
import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { NAVIGATION_DRAWER_TAB_REFLOW_ANIMATION_ID } from '@/navigation/animation/constants/NavigationDrawerTabReflowAnimationId';
import { navigationMenuItemsDraftState } from '@/navigation-menu-item/common/states/navigationMenuItemsDraftState';
import { MainNavigationDrawerTabSwitcher } from '@/navigation/components/MainNavigationDrawerTabSwitcher';
import { isNavigationDrawerExpandedState } from '@/ui/navigation/states/isNavigationDrawerExpanded';
import {
  GetInboxAttentionDocument,
  InboxAttentionLevel,
  PermissionFlagType,
} from '~/generated-metadata/graphql';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import {
  mockCurrentWorkspace,
  mockedUserData,
} from '~/testing/mock-data/users';

type TabSwitcherStoryProps = {
  isExpanded: boolean;
  isEditingLayout: boolean;
  isPinnedToBottom?: boolean;
};

const INBOX_ATTENTION_MOCK = {
  request: { query: GetInboxAttentionDocument },
  result: {
    data: {
      inboxAttention: {
        __typename: 'InboxAttention' as const,
        total: {
          __typename: 'InboxAttentionCount' as const,
          count: 0,
          level: InboxAttentionLevel.NONE,
        },
        triage: {
          __typename: 'InboxAttentionCount' as const,
          count: 0,
          level: InboxAttentionLevel.NONE,
        },
        channels: [],
        directMessages: [],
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
};

const TabSwitcherStory = ({
  isExpanded,
  isEditingLayout,
  isPinnedToBottom,
}: TabSwitcherStoryProps) => {
  const [isDrawerResized, setIsDrawerResized] = useState(false);
  const [store] = useState(() => {
    const initialStore = createStore();

    initialStore.set(isNavigationDrawerExpandedState.atom, isExpanded);
    initialStore.set(currentWorkspaceState.atom, mockCurrentWorkspace);
    initialStore.set(
      isLayoutCustomizationModeEnabledState.atom,
      isEditingLayout,
    );
    initialStore.set(
      navigationMenuItemsDraftState.atom,
      isEditingLayout ? [] : null,
    );
    initialStore.set(currentUserWorkspaceState.atom, {
      ...mockedUserData.currentUserWorkspace,
      permissionFlags: [
        PermissionFlagType.AI,
        PermissionFlagType.AGENT_READ,
        PermissionFlagType.NAVIGATION_UPDATE,
      ],
    });

    return initialStore;
  });

  return (
    <Provider store={store}>
      <MockedProvider mocks={[INBOX_ATTENTION_MOCK]}>
        <MemoryRouter initialEntries={['/']}>
          {isPinnedToBottom ? (
            <>
              <button onClick={() => setIsDrawerResized(true)}>
                Resize drawer
              </button>
              <button
                onClick={() =>
                  store.set(isNavigationDrawerExpandedState.atom, false)
                }
              >
                Collapse drawer
              </button>
              <div
                data-testid="drawer"
                style={{
                  alignItems: 'flex-end',
                  display: 'flex',
                  height: isDrawerResized ? 90 : 140,
                  position: 'relative',
                  width: isDrawerResized ? 180 : 220,
                }}
              >
                <MainNavigationDrawerTabSwitcher isPinnedToBottom />
              </div>
            </>
          ) : (
            <MainNavigationDrawerTabSwitcher />
          )}
        </MemoryRouter>
      </MockedProvider>
    </Provider>
  );
};

const meta: Meta<TabSwitcherStoryProps> = {
  title: 'Modules/Navigation/MainNavigationDrawerTabSwitcher',
  decorators: [ComponentDecorator, ToastDecorator],
  parameters: { container: { width: 240, height: 180 } },
  args: {
    isExpanded: true,
    isEditingLayout: false,
  },
  render: (args) => (
    <TabSwitcherStory
      key={`${args.isExpanded}-${args.isEditingLayout}`}
      isExpanded={args.isExpanded}
      isEditingLayout={args.isEditingLayout}
      isPinnedToBottom={args.isPinnedToBottom}
    />
  ),
};

export default meta;
type Story = StoryObj<TabSwitcherStoryProps>;

const expectHomeAndSettingsTabsOnly = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);

  await expect(
    await canvas.findByRole('button', { name: 'Home' }),
  ).toBeVisible();
  await expect(canvas.getByRole('button', { name: 'Settings' })).toBeVisible();
  await expect(
    canvas.queryByRole('button', { name: /^(AI|Inbox)/ }),
  ).not.toBeInTheDocument();
};

export const Default: Story = {
  play: async ({ canvasElement }) =>
    expectHomeAndSettingsTabsOnly(canvasElement),
};

export const Collapsed: Story = {
  args: { isExpanded: false },
  play: async ({ canvasElement }) =>
    expectHomeAndSettingsTabsOnly(canvasElement),
};

export const HomeTabOffersResetInEditMode: Story = {
  args: { isEditingLayout: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(await canvas.findByRole('button', { name: 'Home' }));
    await userEvent.click(await body.findByText('Reset Home'));

    await expect(
      await body.findByText('Reset Home to default'),
    ).toBeInTheDocument();
  },
};

const getSlidingTabAnimations = (element: HTMLElement) =>
  element
    .getAnimations({ subtree: true })
    .filter(({ id }) => id === NAVIGATION_DRAWER_TAB_REFLOW_ANIMATION_ID);

export const PinnedTabsOnlySlideWhenTheyMove: Story = {
  args: { isPinnedToBottom: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const drawer = await canvas.findByTestId('drawer');
    const homeTab = await canvas.findByRole('button', { name: 'Home' });
    const initialTop = homeTab.getBoundingClientRect().top;

    await userEvent.click(
      canvas.getByRole('button', { name: 'Resize drawer' }),
    );
    await waitFor(() =>
      expect(homeTab.getBoundingClientRect().top).toBeLessThan(initialTop),
    );

    expect(getSlidingTabAnimations(drawer)).toHaveLength(0);

    await userEvent.click(
      canvas.getByRole('button', { name: 'Collapse drawer' }),
    );
    await waitFor(() =>
      expect(getSlidingTabAnimations(drawer).length).toBeGreaterThan(0),
    );
  },
};
