import { MockedProvider } from '@apollo/client/testing/react';
import { styled } from '@linaria/react';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { expect, userEvent, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';
import { themeCssVariables } from 'twenty-ui/theme';
import { INBOX_THREAD_PRESET_FILTER } from 'twenty-shared/ai';

import { InboxPersonalViewDropdown } from '@/inbox/components/InboxPersonalViewDropdown';
import { InboxViewHeading } from '@/inbox/components/InboxViewHeading';
import { INBOX_INSTANCE_ID } from '@/inbox/constants/InboxInstanceId';
import { setInboxSelectedChannelView } from '@/inbox/testing/setInboxSelectedChannelView';
import { inboxSelectedThreadListSourceState } from '@/inbox/states/inboxSelectedThreadListSourceState';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { recordIndexRecordIdsByGroupComponentFamilyState } from '@/object-record/record-index/states/recordIndexRecordIdsByGroupComponentFamilyState';
import { NO_RECORD_GROUP_FAMILY_KEY } from '@/object-record/record-index/states/selectors/recordIndexAllRecordIdsComponentSelector';
import { RecordSelectionComponentInstanceContext } from '@/object-record/record-selection/states/contexts/RecordSelectionComponentInstanceContext';
import { isRecordSelectedComponentFamilyState } from '@/object-record/record-selection/states/isRecordSelectedComponentFamilyState';
import { selectedRecordIdsComponentSelector } from '@/object-record/record-selection/states/selectors/selectedRecordIdsComponentSelector';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import {
  FeatureFlagKey,
  GetInboxAttentionDocument,
  InboxAttentionLevel,
  PermissionFlagType,
} from '~/generated-metadata/graphql';
import { MemoryRouterAppNavigatorProvider } from '~/testing/components/MemoryRouterAppNavigatorProvider';
import {
  mockCurrentWorkspace,
  mockedUserData,
} from '~/testing/mock-data/users';

const SELECTED_THREAD_ID = 'selected-chat';
const OPEN_CHAT_PATH = '/inbox/6f1c2b0e-7a4d-4e8b-9c3f-2d5a1b8e7c60';
const OPEN_OPTION_PATTERN = /^Open\b/;
const NEEDS_INPUT_OPTION_PATTERN = /^Needs input\b/;
const MENTIONS_OPTION_PATTERN = /^Mentions\b/;
const ASSIGNED_TO_ME_OPTION_PATTERN = /^Assigned to me\b/;
const ASSIGNED_OPTION_PATTERN = /^Assigned(?! to me)\b/;
const UNASSIGNED_OPTION_PATTERN = /^Unassigned\b/;

const StyledHeader = styled.div`
  align-items: center;
  background: ${themeCssVariables.background.secondary};
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: space-between;
  padding: ${themeCssVariables.spacing[3]};
  width: 100%;
`;

const PersonalViewStory = () => {
  const { pathname } = useLocation();
  const selectedRecordIds = useAtomComponentSelectorValue(
    selectedRecordIdsComponentSelector,
  );

  return (
    <StyledHeader
      role="region"
      aria-label="Inbox header"
      data-pathname={pathname}
    >
      <InboxViewHeading selectedThreadCount={selectedRecordIds.length} />
      <InboxPersonalViewDropdown />
    </StyledHeader>
  );
};

const meta = {
  title: 'Modules/AI/AiChatInboxPersonalViewDropdown',
  component: InboxPersonalViewDropdown,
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
                    count: 0,
                    level: InboxAttentionLevel.NONE,
                  },
                  triage: {
                    __typename: 'InboxAttentionCount',
                    count: 0,
                    level: InboxAttentionLevel.NONE,
                  },
                  channels: [],
                  directMessages: [],
                  threads: [],
                  triageCounts: {
                    __typename: 'InboxTriageCounts',
                    openCount: 8,
                    needsInputCount: 4,
                    mentionedCount: 2,
                    assignedToMeCount: 1,
                    assignedCount: 3,
                    unassignedCount: 5,
                  },
                },
              },
            },
          },
        ]}
      >
        <RecordSelectionComponentInstanceContext.Provider
          value={{ instanceId: INBOX_INSTANCE_ID }}
        >
          <Story />
        </RecordSelectionComponentInstanceContext.Provider>
      </MockedProvider>
    ),
    ComponentDecorator,
    (Story) => (
      <MemoryRouter initialEntries={[OPEN_CHAT_PATH]}>
        <MemoryRouterAppNavigatorProvider>
          <Story />
        </MemoryRouterAppNavigatorProvider>
      </MemoryRouter>
    ),
  ],
  render: PersonalViewStory,
  parameters: { container: { width: 560, height: 280 } },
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
    setInboxSelectedChannelView(jotaiStore, null);
    jotaiStore.set(inboxSelectedThreadListSourceState.atom, {
      type: 'presetFilter',
      presetFilter: INBOX_THREAD_PRESET_FILTER.OPEN,
    });
    jotaiStore.set(
      recordIndexRecordIdsByGroupComponentFamilyState.atomFamily({
        instanceId: INBOX_INSTANCE_ID,
        familyKey: NO_RECORD_GROUP_FAMILY_KEY,
      }),
      [SELECTED_THREAD_ID],
    );
    jotaiStore.set(
      isRecordSelectedComponentFamilyState.atomFamily({
        instanceId: INBOX_INSTANCE_ID,
        familyKey: SELECTED_THREAD_ID,
      }),
      true,
    );
  },
} satisfies Meta<typeof InboxPersonalViewDropdown>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SwitchViews: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const trigger = canvas.getByRole('button', { name: 'Filter chats' });

    await expect(canvas.getByText('Open')).toBeVisible();
    await expect(canvas.getByText('1 selected')).toBeVisible();
    await userEvent.click(trigger);

    const openOption = await body.findByRole('menuitemradio', {
      name: OPEN_OPTION_PATTERN,
    });

    await expect(openOption).toHaveAttribute('aria-checked', 'true');
    await expect(await within(openOption).findByText('8')).toBeVisible();
    await expect(
      await within(
        body.getByRole('menuitemradio', { name: NEEDS_INPUT_OPTION_PATTERN }),
      ).findByText('4'),
    ).toBeVisible();
    await expect(
      await within(
        body.getByRole('menuitemradio', { name: MENTIONS_OPTION_PATTERN }),
      ).findByText('2'),
    ).toBeVisible();
    await expect(
      await within(
        body.getByRole('menuitemradio', {
          name: ASSIGNED_TO_ME_OPTION_PATTERN,
        }),
      ).findByText('1'),
    ).toBeVisible();
    await expect(
      await within(
        body.getByRole('menuitemradio', { name: ASSIGNED_OPTION_PATTERN }),
      ).findByText('3'),
    ).toBeVisible();
    await expect(
      await within(
        body.getByRole('menuitemradio', { name: UNASSIGNED_OPTION_PATTERN }),
      ).findByText('5'),
    ).toBeVisible();
    await expect(body.queryByText('View')).not.toBeInTheDocument();
    await expect(
      body.queryByRole('menuitemradio', { name: 'Snoozed' }),
    ).not.toBeInTheDocument();

    await userEvent.click(
      body.getByRole('menuitemradio', { name: NEEDS_INPUT_OPTION_PATTERN }),
    );
    await expect(canvas.getByText('Needs input')).toBeVisible();
    await expect(canvas.queryByText('1 selected')).not.toBeInTheDocument();
    await expect(
      canvas.getByRole('region', { name: 'Inbox header' }),
    ).toHaveAttribute('data-pathname', '/inbox');
    await expect(
      jotaiStore.get(inboxSelectedThreadListSourceState.atom),
    ).toEqual({
      type: 'presetFilter',
      presetFilter: INBOX_THREAD_PRESET_FILTER.NEEDS_INPUT,
    });

    await userEvent.click(trigger);
    await userEvent.click(
      await body.findByRole('menuitemradio', {
        name: ASSIGNED_TO_ME_OPTION_PATTERN,
      }),
    );
    await expect(canvas.getByText('Assigned to me')).toBeVisible();

    await userEvent.click(trigger);
    await userEvent.click(
      await body.findByRole('menuitemradio', {
        name: UNASSIGNED_OPTION_PATTERN,
      }),
    );
    await expect(canvas.getByText('Unassigned')).toBeVisible();

    await userEvent.click(trigger);
    await userEvent.click(
      await body.findByRole('menuitemradio', { name: OPEN_OPTION_PATTERN }),
    );
    await expect(canvas.getByText('Open')).toBeVisible();
  },
};

export const FromSnoozed: Story = {
  beforeEach: () => {
    jotaiStore.set(inboxSelectedThreadListSourceState.atom, {
      type: 'presetFilter',
      presetFilter: INBOX_THREAD_PRESET_FILTER.SNOOZED,
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await expect(canvas.getByText('Snoozed')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Filter chats' }));
    await userEvent.click(
      await body.findByRole('menuitemradio', {
        name: MENTIONS_OPTION_PATTERN,
      }),
    );
    await expect(canvas.getByText('Mentions')).toBeVisible();
    await expect(
      jotaiStore.get(inboxSelectedThreadListSourceState.atom),
    ).toEqual({
      type: 'presetFilter',
      presetFilter: INBOX_THREAD_PRESET_FILTER.MENTIONS,
    });
  },
};
