import { randomUUID } from 'node:crypto';
import { parse } from 'graphql';
import {
  type ObjectRecordCreateEvent,
  type ObjectRecordUpdateEvent,
} from 'twenty-shared/database-events';
import { findManyOperationFactory } from 'test/integration/graphql/utils/find-many-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { destroyInboxThread } from 'test/integration/utils/destroy-inbox-thread.util';
import { removeInboxSnoozeEndJobs } from 'test/integration/utils/remove-inbox-snooze-end-jobs.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { runWithReadOnlyChatPermission } from 'test/integration/ai/utils/run-with-read-only-chat-permission.util';
import { InboxDeliveryReason } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-delivery-reason.enum';
import { type InboxDeliveryService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-delivery.service';
import { type InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { type WorkspaceEventEmitter } from 'src/engine/workspace-event-emitter/workspace-event-emitter';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

export const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

export const buildJonyThreadAccess = (threadId: string) => ({
  workspaceId: SEED_APPLE_WORKSPACE_ID,
  workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
  threadId,
});

const PARTICIPANT_FIELDS =
  'id threadId lastReadAt archivedAt snoozedUntil isSubscribed lastMentionedAt mentionsResolvedAt updatedAt';

const UPDATE_INBOX_STATE = parse(
  `mutation UpdateInboxState($threadIds: [UUID!]!, $action: AgentChatInboxAction!, $snoozedUntil: DateTime) { updateAgentChatThreadInboxState(threadIds: $threadIds, action: $action, snoozedUntil: $snoozedUntil) { ${PARTICIPANT_FIELDS} } }`,
);

// Outlasts any test, yet within the delay the test queue fast-forwards
export const buildFutureSnoozedUntil = () =>
  new Date(Date.now() + 30_000).toISOString();

const ASSIGN = parse(
  `mutation Assign($threadId: UUID!, $assigneeWorkspaceMemberId: UUID) { assignAgentChatThread(threadId: $threadId, assigneeWorkspaceMemberId: $assigneeWorkspaceMemberId) }`,
);

export const assign = (
  threadId: string,
  assigneeWorkspaceMemberId: string | null,
  token: string = APPLE_JANE_ADMIN_ACCESS_TOKEN,
) =>
  makeMetadataApiRequest(
    { query: ASSIGN, variables: { threadId, assigneeWorkspaceMemberId } },
    token,
  );

const ASSIGN_THREADS = parse(
  `mutation AssignThreads($threadIds: [UUID!]!, $assigneeWorkspaceMemberId: UUID) { assignAgentChatThreads(threadIds: $threadIds, assigneeWorkspaceMemberId: $assigneeWorkspaceMemberId) }`,
);

export const assignThreads = ({
  threadIds,
  assigneeWorkspaceMemberId,
  token = APPLE_JANE_ADMIN_ACCESS_TOKEN,
}: {
  threadIds: string[];
  assigneeWorkspaceMemberId: string | null;
  token?: string;
}) =>
  makeMetadataApiRequest(
    {
      query: ASSIGN_THREADS,
      variables: { threadIds, assigneeWorkspaceMemberId },
    },
    token,
  );

export const readAssigneeId = async (
  threadId: string,
): Promise<string | null> => {
  const [{ assigneeId }]: { assigneeId: string | null }[] =
    await global.testDataSource.query(
      `SELECT "assigneeId" FROM ${SCHEMA}."inboxThread" WHERE id = $1`,
      [threadId],
    );

  return assigneeId;
};

export const addParticipants = ({
  threadId,
  workspaceMemberIds,
  workspaceMemberId = WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
}: {
  threadId: string;
  workspaceMemberIds: string[];
  workspaceMemberId?: string;
}) =>
  getAppProviderByClassName<InboxDeliveryService>(
    'InboxDeliveryService',
  ).deliverThreadToMemberInboxes({
    workspaceId: SEED_APPLE_WORKSPACE_ID,
    workspaceMemberId,
    threadId,
    workspaceMemberIds,
    reason: InboxDeliveryReason.MENTION,
  });

export const ADD_PARTICIPANTS = parse(
  `mutation AddParticipants($input: AddAgentChatThreadParticipantsInput!) { addAgentChatThreadParticipants(input: $input) }`,
);

export const addParticipantsThroughApi = ({
  threadId,
  workspaceMemberIds,
  token = APPLE_JANE_ADMIN_ACCESS_TOKEN,
}: {
  threadId: string;
  workspaceMemberIds: string[];
  token?: string;
}) =>
  makeMetadataApiRequest(
    {
      query: ADD_PARTICIPANTS,
      variables: { input: { threadId, workspaceMemberIds } },
    },
    token,
  );

type Participant = {
  id: string;
  threadId: string;
  lastReadAt: string | null;
  archivedAt: string | null;
  snoozedUntil: string | null;
  isSubscribed: boolean;
  lastMentionedAt: string | null;
  mentionsResolvedAt: string | null;
  updatedAt: string;
};

export const runInboxAction = (
  action: string,
  threadIds: string | string[],
  {
    token = APPLE_JANE_ADMIN_ACCESS_TOKEN,
    snoozedUntil,
  }: { token?: string; snoozedUntil?: string } = {},
) =>
  makeMetadataApiRequest(
    {
      query: UPDATE_INBOX_STATE,
      variables: { threadIds: [threadIds].flat(), action, snoozedUntil },
    },
    token,
  );

// Read the way the inbox does: rows come with the threads the caller can read
export const findThreadParticipants = async (
  threadId: string,
  token: string,
): Promise<(Participant & { workspaceMemberId: string })[] | undefined> => {
  const response = await makeGraphqlApiRequest(
    findManyOperationFactory({
      objectMetadataSingularName: 'inboxThread',
      objectMetadataPluralName: 'inboxThreads',
      gqlFields: `id participants { edges { node { ${PARTICIPANT_FIELDS} workspaceMemberId } } }`,
      filter: { id: { eq: threadId } },
    }),
    token,
  );

  expect(response.body.errors).toBeUndefined();

  const [thread] = response.body.data.inboxThreads.edges;

  return thread?.node.participants.edges.map(
    ({ node }: { node: Participant & { workspaceMemberId: string } }) => node,
  );
};

export const findMyParticipant = async (
  threadId: string,
  token: string = APPLE_JANE_ADMIN_ACCESS_TOKEN,
): Promise<Participant | undefined> => {
  const workspaceMemberId =
    token === APPLE_JONY_MEMBER_ACCESS_TOKEN
      ? WORKSPACE_MEMBER_DATA_SEED_IDS.JONY
      : WORKSPACE_MEMBER_DATA_SEED_IDS.JANE;

  return (await findThreadParticipants(threadId, token))?.find(
    (participant) => participant.workspaceMemberId === workspaceMemberId,
  );
};

export const readThreadActivity = async (threadId: string) => {
  const [row]: {
    lastActivityAt: Date;
    lastMessageText: string | null;
    lastMessageSenderWorkspaceMemberId: string | null;
    writerWorkspaceMemberIds: string[] | null;
  }[] = await global.testDataSource.query(
    `SELECT "lastActivityAt", "lastMessageText", "lastMessageSenderWorkspaceMemberId", "writerWorkspaceMemberIds"
     FROM ${SCHEMA}."inboxThread" WHERE id = $1`,
    [threadId],
  );

  return row;
};

export const readLastActivityAt = async (threadId: string): Promise<Date> =>
  (await readThreadActivity(threadId)).lastActivityAt;

const createThread = async (): Promise<string> => {
  const threadId = randomUUID();

  await getAppProviderByClassName<InboxThreadService>(
    'InboxThreadService',
  ).createThread({
    workspaceId: SEED_APPLE_WORKSPACE_ID,
    workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
    id: threadId,
    title: 'Participant state',
  });

  return threadId;
};

export const spyOnParticipantEvents = () =>
  jest.spyOn(
    getAppProviderByClassName<WorkspaceEventEmitter>('WorkspaceEventEmitter'),
    'emitDatabaseBatchEvent',
  );

export const findParticipantEvents = (
  eventSpy: ReturnType<typeof spyOnParticipantEvents>,
  threadId: string,
) =>
  eventSpy.mock.calls
    .map(([batchEvent]) => batchEvent)
    .filter(
      (batchEvent) =>
        batchEvent?.objectMetadataNameSingular === 'inboxThreadParticipant',
    )
    .flatMap((batchEvent) =>
      (
        batchEvent!.events as (
          | ObjectRecordCreateEvent<Participant>
          | ObjectRecordUpdateEvent<Participant>
        )[]
      )
        .filter(({ properties }) => properties.after.threadId === threadId)
        .map(({ properties }) => ({
          action: batchEvent!.action,
          updatedFields:
            'updatedFields' in properties ? properties.updatedFields : [],
        })),
    );

export const listParticipantRecordIds = async (
  token: string,
): Promise<string[]> => {
  const response = await makeGraphqlApiRequest(
    findManyOperationFactory({
      objectMetadataSingularName: 'inboxThreadParticipant',
      objectMetadataPluralName: 'inboxThreadParticipants',
      gqlFields: 'id',
      first: 200,
    }),
    token,
  );

  expect(response.body.errors).toBeUndefined();

  return response.body.data.inboxThreadParticipants.edges.map(
    ({ node }: { node: { id: string } }) => node.id,
  );
};

export const runWithJonyReadingEveryChat = (work: () => Promise<void>) =>
  runWithReadOnlyChatPermission({
    workspaceId: SEED_APPLE_WORKSPACE_ID,
    userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
    work,
  });

export const setUpChatThreadParticipantTests = () => {
  const createdThreadIds: string[] = [];

  const createTestThread = async () => {
    const threadId = await createThread();

    createdThreadIds.push(threadId);

    return threadId;
  };

  afterEach(async () => {
    jest.restoreAllMocks();
    await removeInboxSnoozeEndJobs({ threadIds: createdThreadIds });

    for (const threadId of createdThreadIds.splice(0)) {
      await destroyInboxThread({ threadId });
    }
  });

  return { createTestThread };
};
