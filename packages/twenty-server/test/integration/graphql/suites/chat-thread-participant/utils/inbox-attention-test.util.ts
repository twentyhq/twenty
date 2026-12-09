import { randomUUID } from 'node:crypto';
import { parse } from 'graphql';
import { type InboxAttentionPreferences } from 'twenty-shared/ai';
import {
  CREATE_THREAD,
  SCHEMA,
} from 'test/integration/graphql/suites/chat-channel/utils/chat-channel-test.util';
import { assertGraphQLSuccessfulResponse } from 'test/integration/graphql/utils/graphql-test-assertions.util';
import { sendChatParticipationMessage } from 'test/integration/graphql/utils/send-chat-participation-message.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';

import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const { JANE, JONY } = WORKSPACE_MEMBER_DATA_SEED_IDS;

const INBOX_ATTENTION = parse(
  `query InboxAttention { inboxAttention { total { count level } triage { count level } channels { channelId count level } directMessages { threadId count level } triageCounts { openCount needsInputCount mentionedCount assignedToMeCount assignedCount unassignedCount } } }`,
);

const OPEN_THREADS_SUMMARY_COUNTS = parse(
  `query OpenThreadsSummaryCounts { agentChatOpenThreadsSummary { openThreadCount needsInputThreadCount mentionThreadCount assignedToMeThreadCount assignedThreadCount unassignedThreadCount } }`,
);

const OPEN_DIRECT_MESSAGE = parse(
  `mutation OpenDirectMessage($workspaceMemberId: UUID!) { openDirectMessage(workspaceMemberId: $workspaceMemberId) }`,
);

const TRIAGE_COUNT_NAMES = [
  'openCount',
  'needsInputCount',
  'mentionedCount',
  'assignedToMeCount',
  'assignedCount',
  'unassignedCount',
] as const;

type TriageCounts = Record<(typeof TRIAGE_COUNT_NAMES)[number], number>;

type InboxAttention = {
  total: { count: number; level: string };
  triage: { count: number; level: string };
  channels: { channelId: string; count: number; level: string }[];
  directMessages: { threadId: string; count: number; level: string }[];
  triageCounts: TriageCounts;
};

export const findInboxAttention = async (): Promise<InboxAttention> => {
  const response = await makeMetadataApiRequest({ query: INBOX_ATTENTION });

  assertGraphQLSuccessfulResponse(response);

  return response.body.data.inboxAttention;
};

export const findChannelAttention = (
  attention: InboxAttention,
  channelId: string,
) => attention.channels.find((channel) => channel.channelId === channelId);

export const findDirectMessageAttention = (
  attention: InboxAttention,
  threadId: string,
) =>
  attention.directMessages.find(
    (directMessage) => directMessage.threadId === threadId,
  );

export const computeCountChange = (
  before: Pick<InboxAttention, 'total' | 'triage'>,
  after: Pick<InboxAttention, 'total' | 'triage'>,
) => ({
  total: after.total.count - before.total.count,
  triage: after.triage.count - before.triage.count,
});

export const computeTriageCountsChange = (
  before: Pick<InboxAttention, 'triageCounts'>,
  after: Pick<InboxAttention, 'triageCounts'>,
) =>
  Object.fromEntries(
    TRIAGE_COUNT_NAMES.map((name) => [
      name,
      after.triageCounts[name] - before.triageCounts[name],
    ]),
  );

export const findOpenThreadsSummaryCounts = async (): Promise<TriageCounts> => {
  const response = await makeMetadataApiRequest({
    query: OPEN_THREADS_SUMMARY_COUNTS,
  });

  assertGraphQLSuccessfulResponse(response);

  const summary = response.body.data.agentChatOpenThreadsSummary;

  return {
    openCount: summary.openThreadCount,
    needsInputCount: summary.needsInputThreadCount,
    mentionedCount: summary.mentionThreadCount,
    assignedToMeCount: summary.assignedToMeThreadCount,
    assignedCount: summary.assignedThreadCount,
    unassignedCount: summary.unassignedThreadCount,
  };
};

export const storeJanePreferences = (
  inboxAttentionPreferences: InboxAttentionPreferences,
) =>
  getCoreRepository<UserWorkspaceEntity>(UserWorkspaceEntity).update(
    { id: USER_WORKSPACE_DATA_SEED_IDS.JANE },
    { inboxAttentionPreferences },
  );

export const assignWithoutSideEffects = ({
  threadId,
  assigneeId,
}: {
  threadId: string;
  assigneeId: string | null;
}) =>
  global.testDataSource.query(
    `UPDATE ${SCHEMA}."inboxThread" SET "assigneeId" = $1 WHERE id = $2`,
    [assigneeId, threadId],
  );

export const openQuestion = (threadId: string) =>
  global.testDataSource.query(
    `UPDATE ${SCHEMA}."inboxThread" SET "pendingQuestionMessageId" = $1 WHERE id = $2`,
    [randomUUID(), threadId],
  );

export const markReadByJane = (threadId: string) =>
  global.testDataSource.query(
    `UPDATE ${SCHEMA}."inboxThreadParticipant" SET "lastReadAt" = clock_timestamp()
     WHERE "threadId" = $1 AND "workspaceMemberId" = $2`,
    [threadId, JANE],
  );

export const mentionJane = (threadId: string) =>
  global.testDataSource.query(
    `UPDATE ${SCHEMA}."inboxThreadParticipant" SET "lastMentionedAt" = clock_timestamp(), "mentionsResolvedAt" = NULL
     WHERE "threadId" = $1 AND "workspaceMemberId" = $2`,
    [threadId, JANE],
  );

export const openDirectMessageWithJony = async (): Promise<string> => {
  const response = await makeMetadataApiRequest({
    query: OPEN_DIRECT_MESSAGE,
    variables: { workspaceMemberId: JONY },
  });

  assertGraphQLSuccessfulResponse(response);

  return response.body.data.openDirectMessage;
};

export const sendMessageAsJony = async (threadId: string) => {
  assertGraphQLSuccessfulResponse(
    await sendChatParticipationMessage({
      threadId,
      text: 'Hello Jane',
      shouldAssistantReply: false,
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    }),
  );
};

export const sendMessageAsJane = async (threadId: string) => {
  assertGraphQLSuccessfulResponse(
    await sendChatParticipationMessage({
      threadId,
      text: 'Hello Jony',
      shouldAssistantReply: false,
    }),
  );
};

export const openDirectMessageWithJonyMessage = async (): Promise<string> => {
  const threadId = await openDirectMessageWithJony();

  await sendMessageAsJony(threadId);

  return threadId;
};

export const createThreadAsJony = async (
  channelId: string,
): Promise<string> => {
  const response = await makeMetadataApiRequest(
    { query: CREATE_THREAD, variables: { channelId } },
    APPLE_JONY_MEMBER_ACCESS_TOKEN,
  );

  assertGraphQLSuccessfulResponse(response);

  return response.body.data.createChatThread.id;
};

export const deleteThreadsJaneCannotDestroy = async (threadIds: string[]) => {
  await waitForAllJobsToFinish();
  await global.testDataSource.query(
    `DELETE FROM ${SCHEMA}."recordShare" WHERE "recordId" IN (
       SELECT id FROM ${SCHEMA}."inboxThread" WHERE id = ANY($1::uuid[])
       UNION ALL SELECT id FROM ${SCHEMA}."inboxThreadParticipant" WHERE "threadId" = ANY($1::uuid[])
       UNION ALL SELECT id FROM ${SCHEMA}."inboxMessage" WHERE "threadId" = ANY($1::uuid[])
     )`,
    [threadIds],
  );
  await global.testDataSource.query(
    `DELETE FROM ${SCHEMA}."inboxThread" WHERE id = ANY($1::uuid[])`,
    [threadIds],
  );
};
