import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { isDefined } from 'twenty-shared/utils';

import { InboxThreadListItem } from '@/inbox/components/InboxThreadListItem';
import { setInboxSelectedChannelView } from '@/inbox/testing/setInboxSelectedChannelView';
import { aiChatChannelsState } from '@/ai-chat/threads/states/aiChatChannelsState';
import { aiChatThreadParticipantsState } from '@/ai-chat/threads/states/aiChatThreadParticipantsState';
import { setAiChatThreadPermissions } from '@/ai-chat/threads/testing/setAiChatThreadPermissions';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { InboxChannelAssignmentFilter } from '@/inbox/types/InboxChannelAssignmentFilter';
import { InboxChannelThreadFilter } from '@/inbox/types/InboxChannelThreadFilter';
import { InboxChannelThreadStatus } from '@/inbox/types/InboxChannelThreadStatus';
import {
  FeatureFlagKey,
  PermissionFlagType,
} from '~/generated-metadata/graphql';
import { messages } from '~/locales/generated/en';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import {
  mockCurrentWorkspace,
  mockedUserData,
  mockedWorkspaceMemberData,
} from '~/testing/mock-data/users';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

const THREAD_ID = '20202020-0000-4000-8000-0000000000aa';
const THREAD_TITLE = 'Qualify the lead';
const THREAD_ACTIVITY_AT = '2026-10-21T09:00:00.000Z';
const INBOX_EVENT_AT = '2026-10-22T09:00:00.000Z';
const SNOOZED_UNTIL = '2026-10-30T09:00:00.000Z';
const SALES_CHANNEL = {
  id: '3d8a1f5c-6b2e-4c9d-8e7f-0a1b2c3d4e5f',
  name: 'Sales',
  icon: 'IconCoins',
  color: 'green',
  position: 1,
  applicationId: 'workspace-custom-application-id',
  isAccessible: true,
  roleIds: [],
};

const CHAT_OBJECT_METADATA_ITEM = {
  ...getMockObjectMetadataItemOrThrow('note'),
  id: 'chat-object',
  nameSingular: 'inboxThread',
  namePlural: 'inboxThreads',
  fields: [],
  readableFields: [],
  updatableFields: [],
  indexMetadatas: [],
};

type ThreadScope = 'INBOX' | 'SNOOZED' | 'ARCHIVED';

jest.mock('@/ai-chat/threads/hooks/useAiChatThreadRename', () => ({
  useAiChatThreadRename: () => ({
    isRenaming: false,
    draftTitle: '',
    setDraftTitle: jest.fn(),
    startRename: jest.fn(),
    cancelRename: jest.fn(),
    commitRename: jest.fn(),
  }),
}));

let mockIsMobile = false;

jest.mock('twenty-ui/utilities', () => ({
  ...jest.requireActual('twenty-ui/utilities'),
  useIsMobile: () => mockIsMobile,
}));

jest.mock('@/ai-chat/threads/hooks/useExecuteAiChatThreadStatusAction', () => ({
  useExecuteAiChatThreadStatusAction: () => ({
    executeAiChatThreadStatusAction: jest.fn(),
    isPending: false,
  }),
}));

const renderThread = async ({
  scope = 'SNOOZED',
  hasAiPermission = true,
  isInboxEnabled = true,
  isDeleted = false,
  channelStatus,
  pathname = '/inbox',
  onDetach,
}: {
  scope?: ThreadScope;
  hasAiPermission?: boolean;
  isInboxEnabled?: boolean;
  isDeleted?: boolean;
  channelStatus?: InboxChannelThreadStatus;
  pathname?: string;
  onDetach?: () => void;
} = {}) => {
  const thread: AiChatThreadRecord = {
    __typename: 'InboxThread',
    id: THREAD_ID,
    title: THREAD_TITLE,
    createdAt: THREAD_ACTIVITY_AT,
    updatedAt: THREAD_ACTIVITY_AT,
    lastActivityAt: THREAD_ACTIVITY_AT,
    deletedAt: isDeleted ? INBOX_EVENT_AT : null,
    lastMessageText: 'Prepare the next step',
    workspaceMemberId: mockedWorkspaceMemberData.id,
    channelId: isDefined(channelStatus) ? SALES_CHANNEL.id : null,
    channelArchivedAt:
      isDefined(channelStatus) &&
      channelStatus !== InboxChannelThreadStatus.OPEN
        ? INBOX_EVENT_AT
        : null,
    channelSnoozedUntil:
      channelStatus === InboxChannelThreadStatus.SNOOZED ? SNOOZED_UNTIL : null,
  };
  const Wrapper = getJestMetadataAndApolloMocksWrapper({
    objectMetadataItems: [
      ...getTestEnrichedObjectMetadataItemsMock(),
      CHAT_OBJECT_METADATA_ITEM,
    ],
    onInitializeJotaiStore: (store) => {
      store.set(currentWorkspaceState.atom, {
        ...mockCurrentWorkspace,
        featureFlags: [
          ...mockCurrentWorkspace.featureFlags,
          {
            key: FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
            value: isInboxEnabled,
          },
        ],
      });
      store.set(currentUserWorkspaceState.atom, {
        ...mockedUserData.currentUserWorkspace,
        permissionFlags: hasAiPermission ? [PermissionFlagType.AI] : [],
      });
      store.set(currentWorkspaceMemberState.atom, mockedWorkspaceMemberData);
      store.set(currentWorkspaceMembersState.atom, [mockedWorkspaceMemberData]);
      store.set(
        aiChatChannelsState.atom,
        isDefined(channelStatus) ? [SALES_CHANNEL] : [],
      );
      setInboxSelectedChannelView(
        store,
        isDefined(channelStatus)
          ? {
              channelId: SALES_CHANNEL.id,
              channelStatus,
              assignment: InboxChannelAssignmentFilter.ANY,
              filter: InboxChannelThreadFilter.ANY,
            }
          : null,
      );
      setAiChatThreadPermissions({
        store,
        threadId: THREAD_ID,
        permissions: {
          canRead: true,
          canUpdate: true,
          canDelete: true,
          canSoftDelete: true,
        },
      });
      store.set(recordStoreFamilyState.atomFamily(THREAD_ID), thread);
      store.set(aiChatThreadParticipantsState.atom, {
        isLoaded: true,
        rowsByThreadId: {
          [THREAD_ID]: {
            __typename: 'AgentChatThreadParticipant',
            id: '20202020-0000-4000-8000-0000000000bb',
            threadId: THREAD_ID,
            isSubscribed: true,
            archivedAt: scope === 'INBOX' ? null : INBOX_EVENT_AT,
            snoozedUntil: scope === 'SNOOZED' ? SNOOZED_UNTIL : null,
            lastReadAt: THREAD_ACTIVITY_AT,
            lastMentionedAt: null,
            mentionsResolvedAt: null,
            updatedAt: INBOX_EVENT_AT,
          },
        },
      });
    },
  });

  render(
    <Wrapper>
      <MemoryRouter initialEntries={[pathname]}>
        <I18nProvider i18n={i18n}>
          <InboxThreadListItem
            thread={thread}
            isSelected={false}
            onClick={jest.fn()}
            onDetach={onDetach}
          />
        </I18nProvider>
      </MemoryRouter>
    </Wrapper>,
  );

  await screen.findByRole('group', { name: THREAD_TITLE });
};

describe('InboxThreadListItem action availability', () => {
  beforeAll(() => {
    i18n.load({ [SOURCE_LOCALE]: messages });
    i18n.activate(SOURCE_LOCALE);
  });

  beforeEach(() => {
    mockIsMobile = false;
  });

  it.each([
    {
      reason: 'AI permission is missing',
      scope: 'SNOOZED',
      hasAiPermission: false,
    },
    {
      reason: 'the inbox flag is disabled',
      scope: 'ARCHIVED',
      isInboxEnabled: false,
    },
  ] satisfies {
    reason: string;
    scope: ThreadScope;
    hasAiPermission?: boolean;
    isInboxEnabled?: boolean;
  }[])('keeps More when $reason', async (options) => {
    await renderThread(options);

    expect(
      screen.getByRole('button', { name: 'Chat actions' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Change' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Wake now' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Reopen' }),
    ).not.toBeInTheDocument();
  });

  it('shows Change and Wake now without More for an available snoozed chat', async () => {
    await renderThread();

    expect(screen.getByRole('button', { name: 'Change' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Wake now' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Chat actions' }),
    ).not.toBeInTheDocument();
  });

  it('shows Reopen without More for an available archived chat', async () => {
    await renderThread({ scope: 'ARCHIVED' });

    expect(screen.getByRole('button', { name: 'Reopen' })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Chat actions' }),
    ).not.toBeInTheDocument();
  });

  it('keeps More for a linked snoozed chat with a Detach action', async () => {
    await renderThread({ onDetach: jest.fn() });

    expect(
      screen.getByRole('button', { name: 'Chat actions' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Change' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Wake now' }),
    ).toBeInTheDocument();
  });

  it('keeps More without triage actions for a deleted archived chat', async () => {
    await renderThread({ scope: 'ARCHIVED', isDeleted: true });

    expect(
      screen.getByRole('button', { name: 'Chat actions' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Reopen' }),
    ).not.toBeInTheDocument();
  });

  it('shows open channel actions when the personal copy is snoozed', async () => {
    await renderThread({
      scope: 'SNOOZED',
      channelStatus: InboxChannelThreadStatus.OPEN,
    });

    expect(screen.getByRole('button', { name: 'Snooze' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Chat actions' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Wake now' }),
    ).not.toBeInTheDocument();
  });

  it('shows done channel actions when the personal copy is open', async () => {
    await renderThread({
      scope: 'INBOX',
      channelStatus: InboxChannelThreadStatus.DONE,
    });

    expect(screen.getByRole('button', { name: 'Reopen' })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Chat actions' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Snooze' }),
    ).not.toBeInTheDocument();
  });

  it('uses the personal copy outside the inbox despite a selected done channel', async () => {
    await renderThread({
      scope: 'SNOOZED',
      channelStatus: InboxChannelThreadStatus.DONE,
      pathname: '/companies',
    });

    expect(screen.getByRole('button', { name: 'Change' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Wake now' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Reopen' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Chat actions' }),
    ).not.toBeInTheDocument();
  });

  it.each([
    { scope: 'INBOX', hiddenButtons: ['Snooze', 'Done'] },
    { scope: 'SNOOZED', hiddenButtons: ['Change', 'Wake now'] },
    { scope: 'ARCHIVED', hiddenButtons: ['Reopen'] },
  ] satisfies { scope: ThreadScope; hiddenButtons: string[] }[])(
    'leaves $scope triage to More on mobile',
    async ({ scope, hiddenButtons }) => {
      mockIsMobile = true;

      await renderThread({ scope });

      expect(
        screen.getByRole('button', { name: 'Chat actions' }),
      ).toBeInTheDocument();
      hiddenButtons.forEach((name) =>
        expect(screen.queryByRole('button', { name })).not.toBeInTheDocument(),
      );
    },
  );
});
