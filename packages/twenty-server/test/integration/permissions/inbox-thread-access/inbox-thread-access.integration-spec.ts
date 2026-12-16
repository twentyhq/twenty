import { createClient } from 'graphql-sse';
import { OPEN_DIRECT_MESSAGE } from 'test/integration/ai/utils/open-direct-message-mutation.constant';
import { CREATE_THREAD } from 'test/integration/graphql/suites/chat-channel/utils/chat-channel-test.util';
import { ADD_PARTICIPANTS } from 'test/integration/graphql/suites/chat-thread-participant/utils/chat-thread-participant-test.util';
import { assertGraphQLSuccessfulResponse } from 'test/integration/graphql/utils/graphql-test-assertions.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { destroyInboxThread } from 'test/integration/utils/destroy-inbox-thread.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { listInboxThreadIds } from 'test/integration/utils/list-inbox-thread-ids.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';

import { type InboxThreadRuleSyncService } from 'src/engine/permissions/inbox-thread-access/services/inbox-thread-rule-sync.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

const syncRules = async () => {
  await getAppProviderByClassName<InboxThreadRuleSyncService>(
    'InboxThreadRuleSyncService',
  ).syncWorkspace(SEED_APPLE_WORKSPACE_ID);
  await waitForAllJobsToFinish();
};

const findSharesAndPrivateRows = (threadId: string) =>
  global.testDataSource.query(
    `WITH chat_record AS (
       SELECT id, "_isPrivate" FROM ${SCHEMA}."inboxThread" WHERE id = $1
       UNION ALL
       SELECT id, "_isPrivate" FROM ${SCHEMA}."inboxThreadParticipant" WHERE "threadId" = $1
     )
     SELECT id FROM chat_record WHERE "_isPrivate"
     UNION ALL
     SELECT share.id FROM ${SCHEMA}."recordShare" share JOIN chat_record ON chat_record.id = share."recordId"`,
    [threadId],
  );

describe('Chats reached through access rules (integration)', () => {
  const threadIds: string[] = [];
  const directMessageThreadIds: string[] = [];

  const createThread = async (): Promise<string> => {
    const response = await makeMetadataApiRequest({ query: CREATE_THREAD });

    assertGraphQLSuccessfulResponse(response);
    threadIds.push(response.body.data.createChatThread.id);

    return response.body.data.createChatThread.id;
  };

  beforeAll(async () => {
    await syncRules();
  });

  afterAll(async () => {
    for (const threadId of threadIds) {
      await destroyInboxThread({
        threadId,
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });
    }
    for (const threadId of directMessageThreadIds) {
      await global.testDataSource.query(
        `DELETE FROM ${SCHEMA}."inboxThread" WHERE id = $1`,
        [threadId],
      );
    }
  });

  it.each(['onInboxEvent', 'onAgentChatEvent'])(
    'rejects %s for a member without access to the conversation',
    async (subscription) => {
      const threadId = await createThread();
      const client = createClient({
        url: `http://localhost:${APP_PORT}/metadata`,
        headers: { Authorization: `Bearer ${APPLE_JONY_MEMBER_ACCESS_TOKEN}` },
        retryAttempts: 0,
      });

      try {
        const events = client.iterate({
          query: `subscription WatchConversation($threadId: UUID!) {
            ${subscription}(threadId: $threadId) { event }
          }`,
          variables: { threadId },
        });
        const result = await events.next();

        expect(result.value?.errors?.[0]?.extensions?.code).toBe('NOT_FOUND');
      } finally {
        client.dispose();
      }
    },
  );

  it('should open a chat to a member once they take part in it, without any share', async () => {
    const threadId = await createThread();

    expect(
      await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN),
    ).not.toContain(threadId);

    assertGraphQLSuccessfulResponse(
      await makeMetadataApiRequest({
        query: ADD_PARTICIPANTS,
        variables: {
          input: {
            threadId,
            workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JONY],
          },
        },
      }),
    );

    expect(await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN)).toContain(
      threadId,
    );
    expect(await findSharesAndPrivateRows(threadId)).toEqual([]);
  });

  it('should keep a direct message between its two members', async () => {
    const response = await makeMetadataApiRequest({
      query: OPEN_DIRECT_MESSAGE,
      variables: { workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.TIM },
    });

    assertGraphQLSuccessfulResponse(response);

    const threadId = response.body.data.openDirectMessage;

    directMessageThreadIds.push(threadId);

    assertGraphQLSuccessfulResponse(
      await makeMetadataApiRequest({
        query: ADD_PARTICIPANTS,
        variables: {
          input: {
            threadId,
            workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JONY],
          },
        },
      }),
    );

    expect(
      await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN),
    ).not.toContain(threadId);
    expect(await findSharesAndPrivateRows(threadId)).toEqual([]);
  });
});
