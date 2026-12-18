import { MockedProvider } from '@apollo/client/testing/react';
import { styled } from '@linaria/react';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { themeCssVariables } from 'twenty-ui/theme';

import { NavigationDrawerInboxTriageSection } from '@/inbox/components/NavigationDrawerInboxTriageSection';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { NAVIGATION_DRAWER_CONSTRAINTS } from '@/ui/navigation/navigation-drawer/constants/NavigationDrawerConstraints';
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

const StyledNavigation = styled.div`
  background: ${themeCssVariables.background.secondary};
  box-sizing: border-box;
  padding: ${themeCssVariables.spacing[2]};
  width: ${NAVIGATION_DRAWER_CONSTRAINTS.default}px;
`;

const meta: Meta = {
  title: 'Modules/AI/NavigationDrawerAiChatTriageSection',
  component: NavigationDrawerInboxTriageSection,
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
          <Story />
        </StyledNavigation>
      </MockedProvider>
    ),
    ToastDecorator,
    IconsProviderDecorator,
    ComponentWithRouterDecorator,
  ],
  args: { routePath: '/inbox' },
  beforeEach: () => {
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
    await expect(
      canvas.getByRole('button', { name: /^Inbox/ }),
    ).not.toHaveAttribute('aria-expanded');
    await expect(
      canvas.queryByRole('button', { name: 'Snoozed' }),
    ).not.toBeInTheDocument();
  },
};
