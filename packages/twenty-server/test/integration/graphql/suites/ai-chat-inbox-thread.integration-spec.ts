import { randomUUID } from 'node:crypto';

import { parse } from 'graphql';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  RecordShareAccessLevel,
  RecordSharePrincipalType,
} from 'twenty-shared/types';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';

import { INBOX_OBJECT_PERMISSIONS } from 'test/integration/constants/inbox-object-permissions.constant';
import { createOneOperationFactory } from 'test/integration/graphql/utils/create-one-operation-factory.util';
import { destroyOneOperationFactory } from 'test/integration/graphql/utils/destroy-one-operation-factory.util';
import { type GraphQLResponse } from 'test/integration/graphql/utils/graphql-test-assertions.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { findApplicationRoleIds } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-role-ids.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import {
  type ApplicationWithResources,
  setupApplicationWithResources,
} from 'test/integration/metadata/suites/application/utils/setup-application-with-resources.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { destroyInboxThread } from 'test/integration/utils/destroy-inbox-thread.util';
import { generateAppleAdminApplicationTokenPair } from 'test/integration/utils/generate-apple-admin-application-token-pair.util';
import { generateApplicationTokenPair } from 'test/integration/utils/generate-application-token-pair.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { setManualRecordShare } from 'test/integration/utils/set-manual-record-share.util';

import { type InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { AiExceptionCode } from 'src/engine/metadata-modules/ai/ai.exception';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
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

const ASSIGN_THREAD = parse(
  'mutation AssignThread($threadId: UUID!, $assigneeWorkspaceMemberId: UUID) { assignAgentChatThread(threadId: $threadId, assigneeWorkspaceMemberId: $assigneeWorkspaceMemberId) }',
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
  let applicationRoleId: string;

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

  const assignThread = ({
    threadId,
    assigneeWorkspaceMemberId,
    token = applicationToken,
  }: {
    threadId: string;
    assigneeWorkspaceMemberId?: string | null;
    token?: string;
  }) =>
    makeMetadataApiRequest(
      {
        query: ASSIGN_THREAD,
        variables: { threadId, assigneeWorkspaceMemberId },
      },
      token,
    );

  const readAssignment = async (
    threadId: string,
  ): Promise<{
    assigneeId: string | null;
    writerWorkspaceMemberIds: string[] | null;
  }> =>
    (
      await global.testDataSource.query(
        `SELECT "assigneeId", "writerWorkspaceMemberIds" FROM ${SCHEMA}."inboxThread"
         WHERE id = $1`,
        [threadId],
      )
    )[0];

  const readInboxState = ({
    threadId,
    workspaceMemberId = WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
  }: {
    threadId: string;
    workspaceMemberId?: string;
  }): Promise<
    {
      archivedAt: Date | null;
      isSubscribed: boolean;
      lastReadAt: Date | null;
    }[]
  > =>
    global.testDataSource.query(
      `SELECT "archivedAt", "isSubscribed", "lastReadAt" FROM ${SCHEMA}."inboxThreadParticipant"
       WHERE "threadId" = $1 AND "workspaceMemberId" = $2`,
      [threadId, workspaceMemberId],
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

  const grantApplicationRoleAccess = async ({
    threadId,
    accessLevel,
  }: {
    threadId: string;
    accessLevel: RecordShareAccessLevel;
  }): Promise<void> => {
    const { flatObjectMetadataMaps } =
      await getAppProviderByClassName<WorkspaceCacheService>(
        'WorkspaceCacheService',
      ).getOrRecompute(SEED_APPLE_WORKSPACE_ID, ['flatObjectMetadataMaps']);

    await setManualRecordShare({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      enabled: true,
      share: {
        objectMetadataId:
          flatObjectMetadataMaps.byUniversalIdentifier[
            STANDARD_OBJECTS.inboxThread.universalIdentifier
          ]!.id,
        recordId: threadId,
        principalId: applicationRoleId,
        principalType: RecordSharePrincipalType.ROLE,
        accessLevel,
        sourceId: threadId,
      },
    });
  };

  const createMemberThread = async (): Promise<string> => {
    const threadId = randomUUID();

    await getAppProviderByClassName<InboxThreadService>(
      'InboxThreadService',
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
      objectPermissions: INBOX_OBJECT_PERMISSIONS,
    });
    jest.useRealTimers();

    applicationToken = (
      await generateApplicationTokenPair({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        applicationId: application.id,
      })
    ).applicationAccessToken.token;

    const { grantRoleId } = await findApplicationRoleIds({
      input: { id: application.id },
    });

    assertIsDefinedOrThrow(grantRoleId);
    applicationRoleId = grantRoleId;
  });

  afterAll(async () => {
    for (const threadId of threadIds) {
      await destroyInboxThread({ threadId });
    }

    await makeGraphqlApiRequest(
      destroyOneOperationFactory({
        objectMetadataSingularName: 'company',
        gqlFields: 'id',
        recordId: companyId,
      }),
    );

    if (isDefined(application)) {
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier: application.universalIdentifier,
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

  it('lets an application whose role was granted the conversation attach records', async () => {
    const threadId = await createMemberThread();

    await grantApplicationRoleAccess({
      threadId,
      accessLevel: RecordShareAccessLevel.READ_WRITE,
    });

    expect(
      (await attachRecord({ threadId, token: applicationToken })).body,
    ).toEqual({ data: { attachRecordToInboxThread: true } });
    expect(await readCompanyLinks(threadId)).toEqual([{ deletedAt: null }]);
  });

  it('archives the conversation for the members the application wrote to', async () => {
    const threadId = await createApplicationThread();

    expect((await archiveThread({ threadId })).body).toEqual({
      data: { archiveInboxThread: true },
    });
    expect(await readInboxState({ threadId })).toEqual([
      expect.objectContaining({
        archivedAt: expect.anything(),
        isSubscribed: true,
      }),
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
    expect(await readInboxState({ threadId })).toEqual([
      expect.objectContaining({ archivedAt: null, isSubscribed: false }),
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
    expect(await readInboxState({ threadId })).toEqual([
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
    expect(await readInboxState({ threadId })).toEqual([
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
    expect(await readInboxState({ threadId })).toEqual([
      expect.objectContaining({ archivedAt: null }),
    ]);
  });

  describe('assigning a conversation', () => {
    const { JONY, SCOTT, TIM } = WORKSPACE_MEMBER_DATA_SEED_IDS;
    const UNREAD_AND_FOLLOWED = [
      { isSubscribed: true, archivedAt: null, lastReadAt: null },
    ];

    it('assigns, reassigns and unassigns a conversation the application wrote, with no member behind it', async () => {
      const threadId = await createApplicationThread();

      expect(
        (await assignThread({ threadId, assigneeWorkspaceMemberId: TIM })).body,
      ).toEqual({ data: { assignAgentChatThread: true } });
      expect(await readAssignment(threadId)).toEqual({
        assigneeId: TIM,
        writerWorkspaceMemberIds: [TIM],
      });
      expect(
        await readInboxState({ threadId, workspaceMemberId: TIM }),
      ).toEqual(UNREAD_AND_FOLLOWED);

      const reassigned = await makeMetadataApiRequest(
        {
          query: parse(
            'mutation Reassign($threadId: UUID!, $assignee: UUID!) { assignInboxConversation(threadId: $threadId, assigneeWorkspaceMemberId: $assignee) }',
          ),
          variables: { threadId, assignee: JONY },
        },
        applicationToken,
      );

      expect(reassigned.body).toEqual({
        data: { assignInboxConversation: true },
      });

      expect(await readAssignment(threadId)).toEqual({
        assigneeId: JONY,
        writerWorkspaceMemberIds: [TIM, JONY],
      });
      expect(
        await readInboxState({ threadId, workspaceMemberId: JONY }),
      ).toEqual(UNREAD_AND_FOLLOWED);
      expect(
        await readInboxState({ threadId, workspaceMemberId: TIM }),
      ).toEqual([expect.objectContaining({ isSubscribed: true })]);

      expect(
        (await assignThread({ threadId, assigneeWorkspaceMemberId: null }))
          .body,
      ).toEqual({ data: { assignAgentChatThread: true } });
      expect(await readAssignment(threadId)).toEqual({
        assigneeId: null,
        writerWorkspaceMemberIds: [TIM, JONY],
      });
      expect(
        await readInboxState({ threadId, workspaceMemberId: JONY }),
      ).toEqual([expect.objectContaining({ isSubscribed: true })]);
    });

    it('changes nothing when the conversation is already assigned to that member', async () => {
      const threadId = await createApplicationThread();

      await assignThread({ threadId, assigneeWorkspaceMemberId: TIM });
      await archiveThread({ threadId, workspaceMemberIds: [TIM] });

      const inboxStateBefore = await readInboxState({
        threadId,
        workspaceMemberId: TIM,
      });

      expect(inboxStateBefore).toEqual([
        expect.objectContaining({ archivedAt: expect.anything() }),
      ]);
      expect(
        (await assignThread({ threadId, assigneeWorkspaceMemberId: TIM })).body,
      ).toEqual({ data: { assignAgentChatThread: true } });
      expect(
        await readInboxState({ threadId, workspaceMemberId: TIM }),
      ).toEqual(inboxStateBefore);
    });

    it('acts as the member when an application token carries one', async () => {
      const threadId = await createMemberThread();
      const memberApplicationToken = (
        await generateAppleAdminApplicationTokenPair({
          applicationId: application.id,
        })
      ).applicationAccessToken.token;

      expect(
        (
          await assignThread({
            threadId,
            assigneeWorkspaceMemberId: TIM,
            token: memberApplicationToken,
          })
        ).body,
      ).toEqual({ data: { assignAgentChatThread: true } });
      expect(await readAssignment(threadId)).toMatchObject({
        assigneeId: TIM,
      });
      expect(
        await readInboxState({ threadId, workspaceMemberId: TIM }),
      ).toEqual(UNREAD_AND_FOLLOWED);
    });

    it('refuses a conversation the application neither wrote in nor was granted, and assigns one it wrote in', async () => {
      const restrictedApplication = await setupApplicationWithResources({
        name: 'Restricted Inbox Assign Application',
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
        const memberThreadId = await createMemberThread();
        const assignmentBefore = await readAssignment(memberThreadId);

        expectNotFound(
          await assignThread({
            threadId: memberThreadId,
            assigneeWorkspaceMemberId: TIM,
            token,
          }),
          AiExceptionCode.THREAD_NOT_FOUND,
        );
        expectNotFound(
          await assignThread({
            threadId: randomUUID(),
            assigneeWorkspaceMemberId: TIM,
            token,
          }),
          AiExceptionCode.THREAD_NOT_FOUND,
        );
        expect(await readAssignment(memberThreadId)).toEqual(assignmentBefore);
        expect(
          await readInboxState({
            threadId: memberThreadId,
            workspaceMemberId: TIM,
          }),
        ).toEqual([]);

        const applicationThreadId = await createApplicationThread(token);

        expect(
          (
            await assignThread({
              threadId: applicationThreadId,
              assigneeWorkspaceMemberId: TIM,
              token,
            })
          ).body,
        ).toEqual({ data: { assignAgentChatThread: true } });
        expect(await readAssignment(applicationThreadId)).toMatchObject({
          assigneeId: TIM,
        });
      } finally {
        await cleanupApplicationAndAppRegistration({
          applicationUniversalIdentifier:
            restrictedApplication.universalIdentifier,
        });
      }
    });

    it('refuses a call that leaves the assignee out, and keeps the assignee', async () => {
      const threadId = await createApplicationThread();

      await assignThread({ threadId, assigneeWorkspaceMemberId: TIM });

      const response = await assignThread({ threadId });

      expect(response.body.errors?.[0]?.extensions).toMatchObject({
        subCode: AiExceptionCode.INVALID_CHAT_THREAD_ASSIGNEE,
      });
      expect(await readAssignment(threadId)).toMatchObject({
        assigneeId: TIM,
      });
    });

    it('refuses an assignee who cannot reply, and changes nothing', async () => {
      const threadId = await createApplicationThread();

      await assignThread({ threadId, assigneeWorkspaceMemberId: TIM });

      const response = await assignThread({
        threadId,
        assigneeWorkspaceMemberId: SCOTT,
      });

      expect(response.body.errors?.[0]?.extensions).toMatchObject({
        subCode: AiExceptionCode.CHAT_THREAD_ASSIGNEE_CANNOT_REPLY,
      });
      expect(await readAssignment(threadId)).toEqual({
        assigneeId: TIM,
        writerWorkspaceMemberIds: [TIM],
      });
      expect(
        await readInboxState({ threadId, workspaceMemberId: SCOTT }),
      ).toEqual([]);
    });
  });
});
