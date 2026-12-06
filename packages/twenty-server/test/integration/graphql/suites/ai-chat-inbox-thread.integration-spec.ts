import { randomUUID } from 'node:crypto';

import { parse } from 'graphql';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { AGENT_CHAT_OBJECT_PERMISSIONS } from 'test/integration/constants/agent-chat-object-permissions.constant';
import { createOneOperationFactory } from 'test/integration/graphql/utils/create-one-operation-factory.util';
import { destroyOneOperationFactory } from 'test/integration/graphql/utils/destroy-one-operation-factory.util';
import { type GraphQLResponse } from 'test/integration/graphql/utils/graphql-test-assertions.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import {
  type ApplicationWithResources,
  setupApplicationWithResources,
} from 'test/integration/metadata/suites/application/utils/setup-application-with-resources.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { destroyAgentChatThread } from 'test/integration/utils/destroy-agent-chat-thread.util';
import { generateAppleAdminApplicationTokenPair } from 'test/integration/utils/generate-apple-admin-application-token-pair.util';
import { generateApplicationTokenPair } from 'test/integration/utils/generate-application-token-pair.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type AgentChatThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread.service';
import { AgentMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-message-role.enum';
import { AgentTurnStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-turn-status.enum';
import { type AgentConversationWriterService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-conversation-writer.service';
import { AiExceptionCode } from 'src/engine/metadata-modules/ai/ai.exception';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

const ATTACH_RECORD = parse(
  'mutation AttachRecord($input: InboxThreadRecordInput!) { attachRecordToInboxThread(input: $input) }',
);

const DETACH_RECORD = parse(
  'mutation DetachRecord($input: InboxThreadRecordInput!) { detachRecordFromInboxThread(input: $input) }',
);

const ARCHIVE_INBOX_THREAD = parse(
  'mutation ArchiveInboxThread($input: ArchiveInboxThreadInput!) { archiveInboxThread(input: $input) }',
);

const SEND_INBOX_MESSAGE = parse(
  'mutation SendInboxMessage($input: SendInboxMessageInput!) { sendInboxMessage(input: $input) { threadId } }',
);

const expectNotFound = (
  response: GraphQLResponse<Record<string, unknown>>,
  subCode: AiExceptionCode,
) => {
  expect(response.body.errors?.[0]?.extensions).toMatchObject({
    code: 'NOT_FOUND',
    subCode,
  });
};

describe('Inbox thread mutations for members and applications', () => {
  const companyId = randomUUID();
  const threadIds: string[] = [];
  let application: ApplicationWithResources;
  let applicationToken: string;
  let restrictedApplication: ApplicationWithResources;
  let restrictedApplicationToken: string;
  let readOnlyApplication: ApplicationWithResources;
  let readOnlyApplicationToken: string;

  type LinkRecordArgs = {
    threadId: string;
    recordId?: string;
    token?: string;
  };

  const linkRecord = ({
    mutation,
    threadId,
    recordId = companyId,
    token = APPLE_JANE_ADMIN_ACCESS_TOKEN,
  }: LinkRecordArgs & {
    mutation: typeof ATTACH_RECORD;
  }) =>
    makeMetadataApiRequest(
      {
        query: mutation,
        variables: {
          input: { threadId, objectNameSingular: 'company', recordId },
        },
      },
      token,
    );

  const attachRecord = (args: LinkRecordArgs) =>
    linkRecord({ ...args, mutation: ATTACH_RECORD });

  const detachRecord = (args: LinkRecordArgs) =>
    linkRecord({ ...args, mutation: DETACH_RECORD });

  const archiveThread = ({
    threadId,
    workspaceMemberIds = [WORKSPACE_MEMBER_DATA_SEED_IDS.JANE],
    token = applicationToken,
  }: {
    threadId: string;
    workspaceMemberIds?: string[];
    token?: string;
  }) =>
    makeMetadataApiRequest(
      {
        query: ARCHIVE_INBOX_THREAD,
        variables: { input: { threadId, workspaceMemberIds } },
      },
      token,
    );

  const readJaneInboxState = async (
    threadId: string,
  ): Promise<{ archivedAt: Date | null; isSubscribed: boolean }[]> =>
    global.testDataSource.query(
      `SELECT "archivedAt", "isSubscribed" FROM ${SCHEMA}."inboxThreadParticipant"
       WHERE "threadId" = $1 AND "workspaceMemberId" = $2`,
      [threadId, WORKSPACE_MEMBER_DATA_SEED_IDS.JANE],
    );

  const readCompanyLinks = (
    threadId: string,
  ): Promise<{ deletedAt: Date | null }[]> =>
    global.testDataSource.query(
      `SELECT "deletedAt" FROM ${SCHEMA}."inboxThreadTarget"
       WHERE "threadId" = $1 AND "targetCompanyId" = $2
       ORDER BY "createdAt" ASC`,
      [threadId, companyId],
    );

  const createMemberThread = async (): Promise<string> => {
    const threadId = randomUUID();

    await getAppProviderByClassName<AgentChatThreadService>(
      'AgentChatThreadService',
    ).createThread({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      id: threadId,
      title: 'Renewal prep',
    });
    threadIds.push(threadId);

    return threadId;
  };

  const createApplicationThread = async (
    token = applicationToken,
  ): Promise<string> => {
    const response = await makeMetadataApiRequest(
      {
        query: SEND_INBOX_MESSAGE,
        variables: {
          input: {
            workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JANE],
            threadKey: `inbox-thread-${randomUUID()}`,
            idempotencyKey: 'call-recorded',
            title: 'Your call recording is ready',
            text: 'Your call with Acme was recorded.',
          },
        },
      },
      token,
    );

    if (isDefined(response.body.errors)) {
      throw new Error(
        `Could not send the inbox message: ${JSON.stringify(response.body.errors)}`,
      );
    }

    const { threadId } = response.body.data.sendInboxMessage;

    threadIds.push(threadId);

    return threadId;
  };

  const recordMemberMessageSentThroughApplication = async ({
    threadId,
    applicationId,
  }: {
    threadId: string;
    applicationId: string;
  }): Promise<void> => {
    const conversationWriter =
      getAppProviderByClassName<AgentConversationWriterService>(
        'AgentConversationWriterService',
      );
    const turnId = randomUUID();

    await conversationWriter.insertTurn({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      id: turnId,
      threadId,
      agentId: null,
      status: AgentTurnStatus.COMPLETED,
    });
    await conversationWriter.insertMessage({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      threadId,
      turnId,
      role: AgentMessageRole.USER,
      agentId: null,
      senderWorkspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      senderApplicationId: applicationId,
      parts: [{ type: 'text', text: 'Summarize the renewal call' }],
    });
  };

  beforeAll(async () => {
    await makeGraphqlApiRequest(
      createOneOperationFactory({
        objectMetadataSingularName: 'company',
        gqlFields: 'id',
        data: { id: companyId, name: 'Inbox thread account' },
      }),
    );

    application = await setupApplicationWithResources({
      name: 'Inbox Thread Application',
      permissionFlagUniversalIdentifiers: [SystemPermissionFlag.AI],
      canReadAndUpdateAllObjectRecords: true,
      objectPermissions: AGENT_CHAT_OBJECT_PERMISSIONS,
    });
    jest.useRealTimers();

    applicationToken = (
      await generateApplicationTokenPair({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        applicationId: application.id,
      })
    ).applicationAccessToken.token;

    restrictedApplication = await setupApplicationWithResources({
      name: 'Inbox Thread Application Without Chats',
      permissionFlagUniversalIdentifiers: [SystemPermissionFlag.AI],
    });
    readOnlyApplication = await setupApplicationWithResources({
      name: 'Inbox Thread Application Reading Chats',
      permissionFlagUniversalIdentifiers: [SystemPermissionFlag.AI],
      objectPermissions: AGENT_CHAT_OBJECT_PERMISSIONS.map(
        ({ objectUniversalIdentifier }) => ({
          objectUniversalIdentifier,
          canReadObjectRecords: true,
        }),
      ),
    });
    jest.useRealTimers();

    restrictedApplicationToken = (
      await generateApplicationTokenPair({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        applicationId: restrictedApplication.id,
      })
    ).applicationAccessToken.token;
    readOnlyApplicationToken = (
      await generateApplicationTokenPair({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        applicationId: readOnlyApplication.id,
      })
    ).applicationAccessToken.token;
  });

  afterAll(async () => {
    for (const threadId of threadIds) {
      await destroyAgentChatThread({ threadId });
    }

    await makeGraphqlApiRequest(
      destroyOneOperationFactory({
        objectMetadataSingularName: 'company',
        gqlFields: 'id',
        recordId: companyId,
      }),
    );

    for (const createdApplication of [
      application,
      restrictedApplication,
      readOnlyApplication,
    ].filter(isDefined)) {
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier: createdApplication.universalIdentifier,
      });
    }
  });

  it('links the conversation to the record once, however often a member asks', async () => {
    const threadId = await createMemberThread();

    expect((await attachRecord({ threadId })).body).toEqual({
      data: { attachRecordToInboxThread: true },
    });
    expect((await attachRecord({ threadId })).body).toEqual({
      data: { attachRecordToInboxThread: true },
    });
    expect(await readCompanyLinks(threadId)).toEqual([{ deletedAt: null }]);
  });

  it('soft deletes the link on detach, changes nothing when detached again, and links again on attach', async () => {
    const threadId = await createMemberThread();

    await attachRecord({ threadId });

    expect((await detachRecord({ threadId })).body).toEqual({
      data: { detachRecordFromInboxThread: true },
    });
    expect((await detachRecord({ threadId })).body).toEqual({
      data: { detachRecordFromInboxThread: true },
    });
    expect(await readCompanyLinks(threadId)).toEqual([
      { deletedAt: expect.anything() },
    ]);

    await attachRecord({ threadId });

    expect(await readCompanyLinks(threadId)).toEqual([
      { deletedAt: expect.anything() },
      { deletedAt: null },
    ]);
  });

  it('reports a record the caller cannot read as not found, on attach and on detach', async () => {
    const threadId = await createMemberThread();
    const unreadableRecordId = randomUUID();

    expectNotFound(
      await attachRecord({ threadId, recordId: unreadableRecordId }),
      AiExceptionCode.RECORD_NOT_FOUND,
    );
    expectNotFound(
      await detachRecord({ threadId, recordId: unreadableRecordId }),
      AiExceptionCode.RECORD_NOT_FOUND,
    );
  });

  it('refuses a member who cannot edit the conversation', async () => {
    const threadId = await createMemberThread();

    expectNotFound(
      await attachRecord({ threadId, token: APPLE_JONY_MEMBER_ACCESS_TOKEN }),
      AiExceptionCode.THREAD_NOT_FOUND,
    );
    expect(await readCompanyLinks(threadId)).toEqual([]);
  });

  it('acts as the member when an application token carries one', async () => {
    const threadId = await createMemberThread();
    const memberApplicationToken = (
      await generateAppleAdminApplicationTokenPair({
        applicationId: application.id,
      })
    ).applicationAccessToken.token;

    expect(
      (await attachRecord({ threadId, token: memberApplicationToken })).body,
    ).toEqual({ data: { attachRecordToInboxThread: true } });
    expect(await readCompanyLinks(threadId)).toEqual([{ deletedAt: null }]);
  });

  it('attaches and detaches as the application that wrote in the conversation', async () => {
    const threadId = await createApplicationThread();

    expect(
      (await attachRecord({ threadId, token: applicationToken })).body,
    ).toEqual({ data: { attachRecordToInboxThread: true } });
    expect(await readCompanyLinks(threadId)).toEqual([{ deletedAt: null }]);

    expect(
      (await detachRecord({ threadId, token: applicationToken })).body,
    ).toEqual({ data: { detachRecordFromInboxThread: true } });
    expect(await readCompanyLinks(threadId)).toEqual([
      { deletedAt: expect.anything() },
    ]);
  });

  it('refuses to attach a record the authoring application cannot read', async () => {
    const restrictedApplication = await setupApplicationWithResources({
      name: 'Restricted Inbox Thread Application',
      permissionFlagUniversalIdentifiers: [SystemPermissionFlag.AI],
    });
    jest.useRealTimers();

    try {
      const token = (
        await generateApplicationTokenPair({
          workspaceId: SEED_APPLE_WORKSPACE_ID,
          applicationId: restrictedApplication.id,
        })
      ).applicationAccessToken.token;
      const threadId = await createApplicationThread(token);

      expectNotFound(
        await attachRecord({ threadId, token }),
        AiExceptionCode.RECORD_NOT_FOUND,
      );
      expect(await readCompanyLinks(threadId)).toEqual([]);
    } finally {
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier:
          restrictedApplication.universalIdentifier,
      });
    }
  });

  it('refuses an application that neither wrote in the conversation nor reaches it through its role', async () => {
    const threadId = await createMemberThread();

    expectNotFound(
      await attachRecord({ threadId, token: restrictedApplicationToken }),
      AiExceptionCode.THREAD_NOT_FOUND,
    );
    expect(await readCompanyLinks(threadId)).toEqual([]);
  });

  it('does not count a message a member sent through the application as the application taking part', async () => {
    const threadId = await createMemberThread();

    await recordMemberMessageSentThroughApplication({
      threadId,
      applicationId: restrictedApplication.id,
    });

    expectNotFound(
      await attachRecord({ threadId, token: restrictedApplicationToken }),
      AiExceptionCode.THREAD_NOT_FOUND,
    );
    expect(await readCompanyLinks(threadId)).toEqual([]);
  });

  it('refuses an application whose role can only read the conversation', async () => {
    const threadId = await createMemberThread();

    expectNotFound(
      await attachRecord({ threadId, token: readOnlyApplicationToken }),
      AiExceptionCode.THREAD_NOT_FOUND,
    );
    expect(await readCompanyLinks(threadId)).toEqual([]);
  });

  it('archives the conversation for the members the application wrote to', async () => {
    const threadId = await createApplicationThread();

    expect((await archiveThread({ threadId })).body).toEqual({
      data: { archiveInboxThread: true },
    });
    expect(await readJaneInboxState(threadId)).toEqual([
      { archivedAt: expect.anything(), isSubscribed: true },
    ]);
  });

  it('leaves a member who stopped following the conversation unsubscribed', async () => {
    const threadId = await createApplicationThread();

    await global.testDataSource.query(
      `UPDATE ${SCHEMA}."inboxThreadParticipant" SET "isSubscribed" = false
       WHERE "threadId" = $1 AND "workspaceMemberId" = $2`,
      [threadId, WORKSPACE_MEMBER_DATA_SEED_IDS.JANE],
    );

    expect((await archiveThread({ threadId })).body).toEqual({
      data: { archiveInboxThread: true },
    });
    expect(await readJaneInboxState(threadId)).toEqual([
      { archivedAt: null, isSubscribed: false },
    ]);
  });

  it('refuses an application that did not write in the conversation', async () => {
    const threadId = await createMemberThread();

    expectNotFound(
      await archiveThread({ threadId, token: restrictedApplicationToken }),
      AiExceptionCode.THREAD_NOT_FOUND,
    );
    expect(await readJaneInboxState(threadId)).toEqual([
      expect.objectContaining({ archivedAt: null }),
    ]);
  });

  it('archives it for nobody when one of the members cannot read it', async () => {
    const threadId = await createApplicationThread();

    expectNotFound(
      await archiveThread({
        threadId,
        workspaceMemberIds: [
          WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
          WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
        ],
      }),
      AiExceptionCode.THREAD_NOT_FOUND,
    );
    expect(await readJaneInboxState(threadId)).toEqual([
      expect.objectContaining({ archivedAt: null }),
    ]);
  });

  it('refuses to archive in a channel a conversation that is in none', async () => {
    const threadId = await createApplicationThread();

    const response = await makeMetadataApiRequest(
      { query: ARCHIVE_INBOX_THREAD, variables: { input: { threadId } } },
      applicationToken,
    );

    expect(response.body.errors?.[0]?.extensions).toMatchObject({
      subCode: AiExceptionCode.CHAT_THREAD_NOT_IN_CHANNEL,
    });
    expect(await readJaneInboxState(threadId)).toEqual([
      expect.objectContaining({ archivedAt: null }),
    ]);
  });

  it('is not open to members, who archive from their own inbox', async () => {
    const threadId = await createApplicationThread();

    const response = await archiveThread({
      threadId,
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    expect(response.body.errors?.[0]).toBeDefined();
    expect(await readJaneInboxState(threadId)).toEqual([
      expect.objectContaining({ archivedAt: null }),
    ]);
  });
});
