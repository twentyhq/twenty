import { parse } from 'graphql';

import { findManyOperationFactory } from 'test/integration/graphql/utils/find-many-operation-factory.util';
import { assertGraphQLSuccessfulResponse } from 'test/integration/graphql/utils/graphql-test-assertions.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { syncChannelVisibilityRules } from 'test/integration/permissions/channel-visibility/utils/sync-channel-visibility-rules.util';
import { destroyAgentChatThread } from 'test/integration/utils/destroy-agent-chat-thread.util';
import { listInboxThreadIds } from 'test/integration/utils/list-inbox-thread-ids.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';

import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

const CREATE_THREAD = parse(
  'mutation CreateThread { createChatThread { id } }',
);

const ADD_PARTICIPANTS = parse(
  'mutation AddParticipants($input: AddAgentChatThreadParticipantsInput!) { addAgentChatThreadParticipants(input: $input) }',
);

const { JANE, JONY } = WORKSPACE_MEMBER_DATA_SEED_IDS;

const createThread = async (token: string): Promise<string> => {
  const response = await makeMetadataApiRequest(
    { query: CREATE_THREAD },
    token,
  );

  assertGraphQLSuccessfulResponse(response);

  return response.body.data.createChatThread.id;
};

const listParticipantMemberIds = async (
  threadId: string,
  token: string,
): Promise<string[]> => {
  const response = await makeGraphqlApiRequest(
    findManyOperationFactory({
      objectMetadataSingularName: 'inboxThreadParticipant',
      objectMetadataPluralName: 'inboxThreadParticipants',
      gqlFields: 'id workspaceMemberId',
      filter: { threadId: { eq: threadId } },
    }),
    token,
  );

  assertGraphQLSuccessfulResponse(response);

  return response.body.data.inboxThreadParticipants.edges.map(
    ({ node }: { node: { workspaceMemberId: string } }) =>
      node.workspaceMemberId,
  );
};

describe('Chat thread access through participant rules', () => {
  const createdThreads: { threadId: string; token: string }[] = [];

  const createTrackedThread = async (token: string): Promise<string> => {
    const threadId = await createThread(token);

    createdThreads.push({ threadId, token });

    return threadId;
  };

  beforeAll(async () => {
    await syncChannelVisibilityRules();
    await waitForAllJobsToFinish();
  });

  afterAll(async () => {
    for (const { threadId, token } of createdThreads) {
      await destroyAgentChatThread({ threadId, token });
    }
  });

  it('lets a member read the chats they own and no one else', async () => {
    const threadId = await createTrackedThread(APPLE_JANE_ADMIN_ACCESS_TOKEN);

    expect(await listInboxThreadIds(APPLE_JANE_ADMIN_ACCESS_TOKEN)).toContain(
      threadId,
    );
    expect(
      await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN),
    ).not.toContain(threadId);
  });

  it("keeps a member's own chat away from a role that reads every record", async () => {
    const threadId = await createTrackedThread(APPLE_JONY_MEMBER_ACCESS_TOKEN);

    expect(await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN)).toContain(
      threadId,
    );
    expect(
      await listInboxThreadIds(APPLE_JANE_ADMIN_ACCESS_TOKEN),
    ).not.toContain(threadId);
  });

  it('opens a chat to a member once they take part in it', async () => {
    const threadId = await createTrackedThread(APPLE_JANE_ADMIN_ACCESS_TOKEN);

    assertGraphQLSuccessfulResponse(
      await makeMetadataApiRequest(
        {
          query: ADD_PARTICIPANTS,
          variables: { input: { threadId, workspaceMemberIds: [JONY] } },
        },
        APPLE_JANE_ADMIN_ACCESS_TOKEN,
      ),
    );

    expect(await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN)).toContain(
      threadId,
    );
    expect(
      await listParticipantMemberIds(threadId, APPLE_JONY_MEMBER_ACCESS_TOKEN),
    ).toEqual([JONY]);
    expect(
      await listParticipantMemberIds(threadId, APPLE_JANE_ADMIN_ACCESS_TOKEN),
    ).toEqual([JANE]);
  });

  it('writes no private flag and no share on chats and their participants', async () => {
    const threadId = await createTrackedThread(APPLE_JANE_ADMIN_ACCESS_TOKEN);

    assertGraphQLSuccessfulResponse(
      await makeMetadataApiRequest(
        {
          query: ADD_PARTICIPANTS,
          variables: { input: { threadId, workspaceMemberIds: [JONY] } },
        },
        APPLE_JANE_ADMIN_ACCESS_TOKEN,
      ),
    );

    const privateRows = await global.testDataSource.query(
      `SELECT id FROM ${SCHEMA}."inboxThread" WHERE id = $1 AND "_isPrivate"
       UNION ALL
       SELECT id FROM ${SCHEMA}."inboxThreadParticipant" WHERE "threadId" = $1 AND "_isPrivate"`,
      [threadId],
    );
    const shareRows = await global.testDataSource.query(
      `SELECT share.id FROM ${SCHEMA}."recordShare" share
       LEFT JOIN ${SCHEMA}."inboxThreadParticipant" participant ON participant.id = share."recordId"
       WHERE share."recordId" = $1 OR participant."threadId" = $1`,
      [threadId],
    );

    expect(privateRows).toEqual([]);
    expect(shareRows).toEqual([]);
  });

  it('gives an API key no chat', async () => {
    const threadId = await createTrackedThread(APPLE_JANE_ADMIN_ACCESS_TOKEN);

    const response = await makeGraphqlApiRequest(
      findManyOperationFactory({
        objectMetadataSingularName: 'inboxThread',
        objectMetadataPluralName: 'inboxThreads',
        gqlFields: 'id',
        filter: { id: { eq: threadId } },
      }),
      API_KEY_ACCESS_TOKEN,
    );

    expect(response.body.data?.inboxThreads?.edges ?? []).toEqual([]);
  });
});
