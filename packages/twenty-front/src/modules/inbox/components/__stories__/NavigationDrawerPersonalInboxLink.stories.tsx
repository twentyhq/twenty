import { MockedProvider } from '@apollo/client/testing/react';
import { styled } from '@linaria/react';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { themeCssVariables } from 'twenty-ui/theme';

import { NavigationDrawerPersonalInboxLink } from '@/inbox/components/NavigationDrawerPersonalInboxLink';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { NavigationDrawer } from '@/ui/navigation/navigation-drawer/components/NavigationDrawer';
import { isNavigationDrawerExpandedState } from '@/ui/navigation/states/isNavigationDrawerExpanded';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import {
  FeatureFlagKey,
  GetInboxAttentionDocument,
  InboxAttentionLevel,
  PermissionFlagType,
} from '~/generated-metadata/graphql';
import { ComponentWithRouterDecorator } from '~/testing/decorators/ComponentWithRouterDecorator';
import { IconsProviderDecorator } from '~/testing/decorators/IconsProviderDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import {
  mockCurrentWorkspace,
  mockedUserData,
} from '~/testing/mock-data/users';

const StyledNavigation = styled.nav`
  background: ${themeCssVariables.background.secondary};
  width: fit-content;
`;

const meta: Meta = {
  title: 'Modules/AI/NavigationDrawerAiChatTriageSection',
  component: NavigationDrawerPersonalInboxLink,
  decorators: [
    (Story) => (
      <MockedProvider
        mocks={[
          {
            request: { query: GetInboxAttentionDocument },
            delay: 0,
            result: {
              data: {
                inboxAttention: {
                  __typename: 'InboxAttention',
                  total: {
                    __typename: 'InboxAttentionCount',
                    count: 1,
                    level: InboxAttentionLevel.RED,
                  },
                  triage: {
                    __typename: 'InboxAttentionCount',
                    count: 1,
                    level: InboxAttentionLevel.RED,
                  },
                  channels: [],
                  directMessages: [],
                  triageCounts: {
                    __typename: 'InboxTriageCounts',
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
          },
        ]}
      >
        <StyledNavigation>
          <NavigationDrawer>
            <Story />
          </NavigationDrawer>
        </StyledNavigation>
      </MockedProvider>
    ),
    ToastDecorator,
    IconsProviderDecorator,
    ComponentWithRouterDecorator,
  ],
  args: { routePath: '/inbox' },
  beforeEach: () => {
    jotaiStore.set(isNavigationDrawerExpandedState.atom, true);
    jotaiStore.set(currentWorkspaceState.atom, {
      ...mockCurrentWorkspace,
      featureFlags: [
        ...mockCurrentWorkspace.featureFlags,
        { key: FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED, value: true },
      ],
    });
    jotaiStore.set(currentUserWorkspaceState.atom, {
      ...mockedUserData.currentUserWorkspace,
      permissionFlags: [PermissionFlagType.AI],
    });
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const NeedsAttention: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('1')).toHaveAttribute(
      'data-badge-color',
      'red',
    );
    const inbox = canvas.getByRole('button', { name: /^Inbox/ });
    const drawer = canvas.getByRole('navigation');

    await expect(inbox).not.toHaveAttribute('aria-expanded');
    await expect(
      inbox.closest('.navigation-drawer-item')?.getBoundingClientRect().right,
    ).toBeLessThan(drawer.getBoundingClientRect().right);
    await expect(
      canvas.queryByRole('button', { name: 'Snoozed' }),
    ).not.toBeInTheDocument();
  },
};
