import {
  INBOX_THREAD_PRESET_FILTER,
  type InboxAction,
  type InboxState,
  type InboxThreadConversationType,
  turnViewPresetFilterIntoRecordGqlOperationFilter,
  getInboxThreadStatus,
  isInboxThreadInPresetFilter,
} from 'twenty-shared/ai';
import {
  type RecordGqlOperationFilter,
  ViewPresetFilter,
} from 'twenty-shared/types';
import { assertGraphQLSuccessfulResponse } from 'test/integration/graphql/utils/graphql-test-assertions.util';
import { findManyOperationFactory } from 'test/integration/graphql/utils/find-many-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { ARCHIVE_INBOX_THREADS_BY_FILTER } from 'test/integration/graphql/suites/chat-thread-participant/utils/archive-inbox-threads-by-filter-mutation.constant';
import { ASSIGN_INBOX_THREADS_BY_FILTER } from 'test/integration/graphql/suites/chat-thread-participant/utils/assign-inbox-threads-by-filter-mutation.constant';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { expectEventually } from 'test/integration/utils/expect-eventually.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { mockConfigVariables } from 'test/integration/utils/mock-config-variables.util';
import { type InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';
import {
  SNOOZE_IN_CHANNEL,
  buildFutureSnoozedUntil,
  findChannelThreadIds,
  runInboxAction,
  runThreadMutation,
  setUpChatChannelTests,
} from 'test/integration/graphql/suites/chat-channel/utils/chat-channel-test.util';
import {
  addParticipants,
  assign,
} from 'test/integration/graphql/suites/chat-thread-participant/utils/chat-thread-participant-test.util';

const { JANE, JONY } = WORKSPACE_MEMBER_DATA_SEED_IDS;

type ThreadStateStep = (threadId: string) => Promise<unknown>;

const runPersonalInboxAction =
  (action: InboxAction): ThreadStateStep =>
  async (threadId) =>
    assertGraphQLSuccessfulResponse(
      await runInboxAction(
        action,
        threadId,
        APPLE_JANE_ADMIN_ACCESS_TOKEN,
        action === 'SNOOZE' ? buildFutureSnoozedUntil() : null,
      ),
    );

const markAsDoneInChannel: ThreadStateStep = async (threadId) =>
  assertGraphQLSuccessfulResponse(
    await runThreadMutation('markAgentChatThreadAsDoneInChannel', threadId),
  );

const snoozeInChannel: ThreadStateStep = async (threadId) =>
  assertGraphQLSuccessfulResponse(
    await makeMetadataApiRequest({
      query: SNOOZE_IN_CHANNEL,
      variables: { threadId, snoozedUntil: buildFutureSnoozedUntil() },
    }),
  );

const unassign: ThreadStateStep = async (threadId) =>
  assertGraphQLSuccessfulResponse(await assign(threadId, null));

const mentionJane: ThreadStateStep = (threadId) =>
  addParticipants({
    threadId,
    workspaceMemberIds: [JANE],
    workspaceMemberId: JONY,
  });

const addNewActivity: ThreadStateStep = (threadId) =>
  getAppProviderByClassName<InboxThreadService>(
    'InboxThreadService',
  ).recordThreadActivity({
    workspaceId: SEED_APPLE_WORKSPACE_ID,
    threadId,
    text: 'New activity',
  });

const PERSONAL_THREAD_STATES: ThreadStateStep[][] = [
  [],
  [runPersonalInboxAction('ARCHIVE')],
  [runPersonalInboxAction('ARCHIVE'), addNewActivity],
  [runPersonalInboxAction('SNOOZE')],
  [runPersonalInboxAction('SNOOZE'), addNewActivity],
  [unassign, runPersonalInboxAction('UNSUBSCRIBE')],
  [mentionJane],
  [mentionJane, runPersonalInboxAction('READ')],
];

const CHANNEL_THREAD_STATES: ThreadStateStep[][] = [
  [],
  [markAsDoneInChannel],
  [markAsDoneInChannel, addNewActivity],
  [snoozeInChannel],
  [snoozeInChannel, addNewActivity],
];

type LoadedThread = {
  id: string;
  conversationType: InboxThreadConversationType;
  lastActivityAt: string | null;
  participants: {
    edges: { node: InboxState & { workspaceMemberId: string } }[];
  };
};

const findThreads = async (
  filter: RecordGqlOperationFilter,
): Promise<LoadedThread[]> => {
  const response = await makeGraphqlApiRequest(
    findManyOperationFactory({
      objectMetadataSingularName: 'inboxThread',
      objectMetadataPluralName: 'inboxThreads',
      gqlFields:
        'id conversationType lastActivityAt participants { edges { node { workspaceMemberId lastReadAt archivedAt snoozedUntil isSubscribed lastMentionedAt mentionsResolvedAt } } }',
      filter,
      first: 200,
    }),
    APPLE_JANE_ADMIN_ACCESS_TOKEN,
  );

  expect(response.body.errors).toBeUndefined();

  return response.body.data.inboxThreads.edges.map(
    ({ node }: { node: LoadedThread }) => node,
  );
};

const findThreadIds = async (
  filter: RecordGqlOperationFilter,
): Promise<string[]> => (await findThreads(filter)).map(({ id }) => id).sort();

describe('Chat view preset filters through the record API', () => {
  const { createChannel, createThreadInChannel } = setUpChatChannelTests();

  const createThreadsInStates = async (threadStates: ThreadStateStep[][]) => {
    const channelId = await createChannel();
    const threadIds: string[] = [];

    for (const threadStateSteps of threadStates) {
      const threadId = await createThreadInChannel(channelId);

      for (const threadStateStep of threadStateSteps) {
        await threadStateStep(threadId);
      }

      threadIds.push(threadId);
    }

    return { channelId, threadIds };
  };

  it('archives only the selected open channel copies', async () => {
    const { channelId, threadIds } = await createThreadsInStates([
      [],
      [],
      [snoozeInChannel],
    ]);
    const [excludedId, selectedId] = threadIds;
    const viewFilter = {
      and: [
        {},
        { channelId: { eq: channelId } },
        turnViewPresetFilterIntoRecordGqlOperationFilter({
          presetFilter: ViewPresetFilter.INBOX_CHANNEL_OPEN,
          currentWorkspaceMemberId: JANE,
        }),
        { not: { id: { in: [excludedId] } } },
      ],
    };

    const response = await makeMetadataApiRequest({
      query: ARCHIVE_INBOX_THREADS_BY_FILTER,
      variables: {
        target: 'CHANNEL',
        filter: { and: [{ deletedAt: { is: 'NULL' } }, viewFilter] },
      },
    });

    assertGraphQLSuccessfulResponse(response);
    expect(response.body.data.result.skippedCount).toBe(0);
    expect(
      (await findChannelThreadIds(channelId, { status: 'DONE' })).threadIds,
    ).toEqual([selectedId]);
    expect(
      (await findChannelThreadIds(channelId, { status: 'OPEN' })).threadIds,
    ).toEqual([excludedId]);
  });

  it('unassigns the matches past the mutation limit in the background, as matches leave the filter', async () => {
    const batchSize = 30;
    const mutationLimit = batchSize + 1;
    const { channelId, threadIds } = await createThreadsInStates(
      Array.from({ length: mutationLimit + 2 }, () => []),
    );
    const [excludedId, ...selectedIds] = threadIds;

    mockConfigVariables({ MUTATION_MAXIMUM_AFFECTED_RECORDS: mutationLimit });

    const response = await makeMetadataApiRequest({
      query: ASSIGN_INBOX_THREADS_BY_FILTER,
      variables: {
        assigneeWorkspaceMemberId: null,
        filter: {
          and: [
            { channelId: { eq: channelId } },
            { assigneeId: { eq: JANE } },
            { not: { id: { in: [excludedId] } } },
          ],
        },
      },
    });

    assertGraphQLSuccessfulResponse(response);
    expect(response.body.data.result).toEqual({
      skippedCount: 0,
      isContinuingInBackground: true,
    });
    await expectEventually(async () =>
      expect(
        await findThreadIds({
          channelId: { eq: channelId },
          assigneeId: { is: 'NULL' },
        }),
      ).toEqual(selectedIds.sort()),
    );
    expect(
      await findThreadIds({
        channelId: { eq: channelId },
        assigneeId: { eq: JANE },
      }),
    ).toEqual([excludedId]);
  });

  it('lists the same chats as the inbox tabs for each personal preset', async () => {
    const { threadIds } = await createThreadsInStates(PERSONAL_THREAD_STATES);
    const threads = await findThreads({ id: { in: threadIds } });

    expect(threads).toHaveLength(PERSONAL_THREAD_STATES.length);

    for (const [viewPresetFilter, tabPresetFilter] of [
      [ViewPresetFilter.INBOX_OPEN, INBOX_THREAD_PRESET_FILTER.OPEN],
      [ViewPresetFilter.INBOX_SNOOZED, INBOX_THREAD_PRESET_FILTER.SNOOZED],
      [ViewPresetFilter.INBOX_DONE, INBOX_THREAD_PRESET_FILTER.DONE],
      [ViewPresetFilter.INBOX_MENTIONS, INBOX_THREAD_PRESET_FILTER.MENTIONS],
    ] as const) {
      const threadIdsInTab = threads
        .filter((thread) =>
          isInboxThreadInPresetFilter({
            thread,
            inboxStatus: {
              ...getInboxThreadStatus({
                lastActivityAt: thread.lastActivityAt,
                participant: thread.participants.edges.find(
                  ({ node }) => node.workspaceMemberId === JANE,
                )?.node,
              }),
              isAssignedToMe: false,
            },
            presetFilter: tabPresetFilter,
          }),
        )
        .map(({ id }) => id)
        .sort();

      expect(threadIdsInTab.length).toBeGreaterThan(0);
      expect(
        await findThreadIds({
          and: [
            { id: { in: threadIds } },
            turnViewPresetFilterIntoRecordGqlOperationFilter({
              presetFilter: viewPresetFilter,
              currentWorkspaceMemberId: JANE,
            }),
          ],
        }),
      ).toEqual(threadIdsInTab);
    }
  });

  it('lists the same chats as the channel status query for each channel preset', async () => {
    const { channelId } = await createThreadsInStates(CHANNEL_THREAD_STATES);

    for (const [viewPresetFilter, status] of [
      [ViewPresetFilter.INBOX_CHANNEL_OPEN, 'OPEN'],
      [ViewPresetFilter.INBOX_CHANNEL_SNOOZED, 'SNOOZED'],
      [ViewPresetFilter.INBOX_CHANNEL_DONE, 'DONE'],
    ] as const) {
      const { threadIds: threadIdsInChannelStatus } =
        await findChannelThreadIds(channelId, { status });

      expect(threadIdsInChannelStatus.length).toBeGreaterThan(0);
      expect(
        await findThreadIds({
          and: [
            { channelId: { eq: channelId } },
            turnViewPresetFilterIntoRecordGqlOperationFilter({
              presetFilter: viewPresetFilter,
              currentWorkspaceMemberId: undefined,
            }),
          ],
        }),
      ).toEqual([...threadIdsInChannelStatus].sort());
    }
  });
});
