import { randomUUID } from 'node:crypto';

import { ATTACH_CONVERSATION_TO_RECORDS_TOOL_NAME } from 'twenty-shared/ai';

import { createOneOperationFactory } from 'test/integration/graphql/utils/create-one-operation-factory.util';
import { destroyOneOperationFactory } from 'test/integration/graphql/utils/destroy-one-operation-factory.util';
import { findManyOperationFactory } from 'test/integration/graphql/utils/find-many-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { destroyInboxThread } from 'test/integration/utils/destroy-inbox-thread.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { type ToolRegistryService } from 'src/engine/core-modules/tool-provider/services/tool-registry.service';
import { InboxMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-role.enum';
import { type InboxActorService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-actor.service';
import { type InboxService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox.service';
import { type InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const getInboxThreadService = () =>
  getAppProviderByClassName<InboxThreadService>('InboxThreadService');

const workspaceId = SEED_APPLE_WORKSPACE_ID;
const workspaceMemberId = WORKSPACE_MEMBER_DATA_SEED_IDS.JANE;
const userWorkspaceId = USER_WORKSPACE_DATA_SEED_IDS.JANE;
const companyId = randomUUID();

describe('Attaching a conversation to a record from a chat turn', () => {
  let chat: InboxService;
  let actors: InboxActorService;
  let toolRegistry: ToolRegistryService;
  let message: Awaited<ReturnType<InboxService['addMessage']>>;
  const threadId = randomUUID();

  beforeAll(async () => {
    chat = getAppProviderByClassName<InboxService>('InboxService');
    actors = getAppProviderByClassName<InboxActorService>('InboxActorService');
    toolRegistry = getAppProviderByClassName<ToolRegistryService>(
      'ToolRegistryService',
    );
    await makeGraphqlApiRequest(
      createOneOperationFactory({
        objectMetadataSingularName: 'company',
        gqlFields: 'id',
        data: { id: companyId, name: 'Renewal account' },
      }),
    );
    await getInboxThreadService().createThread({
      workspaceId,
      workspaceMemberId,
      id: threadId,
      title: 'Renewal prep',
    });
    message = await chat.addMessage({
      workspaceId,
      threadId,
      workspaceMemberId,
      uiMessage: {
        role: InboxMessageRole.USER,
        parts: [{ type: 'text', text: 'Prepare the renewal call' }],
      },
    });
  });

  afterAll(async () => {
    await destroyInboxThread({ threadId });
    await makeGraphqlApiRequest(
      destroyOneOperationFactory({
        objectMetadataSingularName: 'company',
        gqlFields: 'id',
        recordId: companyId,
      }),
    );
  });

  const attach = async (
    records: { objectName: string; recordId: string }[],
  ) => {
    const {
      authorizedConversation: { authContext },
    } = await actors.authorizeJob({
      workspaceId,
      threadId,
      messageId: message.id,
      turnId: message.turnId!,
      userWorkspaceId,
    });

    return toolRegistry.resolveAndExecute(
      ATTACH_CONVERSATION_TO_RECORDS_TOOL_NAME,
      { records },
      { workspaceId, threadId, userWorkspaceId, authContext },
    );
  };

  const listConversationIdsAttachedTo = async (recordId: string) => {
    const response = await makeGraphqlApiRequest(
      findManyOperationFactory({
        objectMetadataSingularName: 'inboxThreadTarget',
        objectMetadataPluralName: 'inboxThreadTargets',
        gqlFields: 'id threadId',
        filter: { targetCompanyId: { eq: recordId } },
      }),
    );

    expect(response.body.errors).toBeUndefined();

    return response.body.data.inboxThreadTargets.edges.map(
      ({ node }: { node: { threadId: string } }) => node.threadId,
    );
  };

  it('links the conversation to the record once, however often it is asked', async () => {
    await expect(
      attach([
        { objectName: 'company', recordId: companyId },
        { objectName: 'company', recordId: companyId },
      ]),
    ).resolves.toMatchObject({ success: true });
    await expect(
      attach([
        { objectName: 'company', recordId: companyId },
        { objectName: 'company', recordId: companyId },
      ]),
    ).resolves.toMatchObject({ success: true });

    const attachedConversationIds =
      await listConversationIdsAttachedTo(companyId);

    expect(
      attachedConversationIds.filter(
        (conversationId: string) => conversationId === threadId,
      ),
    ).toHaveLength(1);
  });

  it('reports a record that does not exist without attaching anything', async () => {
    const missingRecordId = randomUUID();

    await expect(
      attach([{ objectName: 'company', recordId: missingRecordId }]),
    ).resolves.toMatchObject({
      success: false,
      message: 'Failed to attach this conversation to records',
      error: expect.stringContaining('Record not found'),
    });
  });

  it('keeps the records it could attach when others fail, and warns about the rest', async () => {
    const missingRecordId = randomUUID();

    await expect(
      attach([
        { objectName: 'company', recordId: companyId },
        { objectName: 'company', recordId: missingRecordId },
      ]),
    ).resolves.toMatchObject({
      success: true,
      message: 'Attached this conversation to 1 of 2 records',
      result: {
        attached: [{ objectName: 'company', recordId: companyId }],
        failed: [
          {
            objectName: 'company',
            recordId: missingRecordId,
            error: 'Record not found',
          },
        ],
      },
      warnings: [`company ${missingRecordId}: Record not found`],
    });
  });

  it('reports an object conversations cannot be attached to', async () => {
    await expect(
      attach([{ objectName: 'unknownObject', recordId: companyId }]),
    ).resolves.toMatchObject({
      success: false,
      error: expect.stringContaining('Unknown object "unknownObject"'),
    });
  });
});
