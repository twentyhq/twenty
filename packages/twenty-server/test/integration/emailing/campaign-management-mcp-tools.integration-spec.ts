import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import { createOneOperation } from 'test/integration/graphql/utils/create-one-operation.util';
import { destroyOneOperationFactory } from 'test/integration/graphql/utils/destroy-one-operation-factory.util';
import { findOneOperation } from 'test/integration/graphql/utils/find-one-operation.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { v4 } from 'uuid';

const createRecord = async ({
  objectMetadataSingularName,
  input,
}: {
  objectMetadataSingularName: string;
  input: Record<string, unknown>;
}) => {
  const { errors } = await createOneOperation({
    objectMetadataSingularName,
    input,
  });

  expect(errors).toBeUndefined();
};

const destroyRecord = ({
  objectMetadataSingularName,
  recordId,
}: {
  objectMetadataSingularName: string;
  recordId: string;
}) =>
  makeGraphqlApiRequest(
    destroyOneOperationFactory({
      objectMetadataSingularName,
      gqlFields: 'id',
      recordId,
    }),
  );

const readCampaign = async (campaignId: string) => {
  const { data } = await findOneOperation({
    objectMetadataSingularName: 'messageCampaign',
    gqlFields: 'name status subject listId',
    filter: { id: { eq: campaignId } },
  });

  return data.findResponse;
};

describe('Campaign management tools through MCP (integration)', () => {
  const listId = v4();
  const personId = v4();
  const memberId = v4();
  const draftCampaignId = v4();
  const scheduledCampaignId = v4();
  const recordsToDestroy: {
    objectMetadataSingularName: string;
    recordId: string;
  }[] = [];

  beforeAll(async () => {
    await createRecord({
      objectMetadataSingularName: 'messageList',
      input: { id: listId, name: 'Management list' },
    });
    await createRecord({
      objectMetadataSingularName: 'person',
      input: {
        id: personId,
        emails: { primaryEmail: `mcp-management-${personId}@example.com` },
      },
    });
    await createRecord({
      objectMetadataSingularName: 'messageListMember',
      input: { id: memberId, listId, personId },
    });
    await createRecord({
      objectMetadataSingularName: 'messageCampaign',
      input: {
        id: draftCampaignId,
        name: 'Spring newsletter',
        subject: 'Spring is here',
        listId,
      },
    });
    await createRecord({
      objectMetadataSingularName: 'messageCampaign',
      input: {
        id: scheduledCampaignId,
        name: 'Scheduled newsletter',
        status: 'SCHEDULED',
        scheduledAt: new Date(Date.now() + 86_400_000).toISOString(),
        listId,
      },
    });
  });

  afterAll(async () => {
    for (const recordToDestroy of recordsToDestroy) {
      await destroyRecord(recordToDestroy);
    }
    await destroyRecord({
      objectMetadataSingularName: 'messageCampaign',
      recordId: scheduledCampaignId,
    });
    await destroyRecord({
      objectMetadataSingularName: 'messageCampaign',
      recordId: draftCampaignId,
    });
    await destroyRecord({
      objectMetadataSingularName: 'messageListMember',
      recordId: memberId,
    });
    await destroyRecord({
      objectMetadataSingularName: 'person',
      recordId: personId,
    });
    await destroyRecord({
      objectMetadataSingularName: 'messageList',
      recordId: listId,
    });
  });

  describe('campaigns', () => {
    it.each([
      ['a member', APPLE_JANE_ADMIN_ACCESS_TOKEN],
      ['an API key', API_KEY_ACCESS_TOKEN],
    ])(
      'should let %s copy a campaign into a new draft with save_campaign',
      async (_callerName, token) => {
        const output = await executeToolThroughMcp<{
          campaignId: string;
          campaignName: string;
          created: boolean;
        }>({
          toolName: 'save_campaign',
          toolArguments: {
            copyFromId: draftCampaignId,
            subject: 'Summer is here',
          },
          token,
        });

        expect(output).toMatchObject({
          success: true,
          result: { campaignName: 'Spring newsletter (Copy)', created: true },
        });

        const copiedCampaignId = output.result?.campaignId;

        jestExpectToBeDefined(copiedCampaignId);
        recordsToDestroy.push({
          objectMetadataSingularName: 'messageCampaign',
          recordId: copiedCampaignId,
        });

        expect(await readCampaign(copiedCampaignId)).toMatchObject({
          name: 'Spring newsletter (Copy)',
          status: 'DRAFT',
          subject: 'Summer is here',
          listId,
        });
      },
    );

    it('should refuse to edit and copy in the same call', async () => {
      const output = await executeToolThroughMcp({
        toolName: 'save_campaign',
        toolArguments: { id: draftCampaignId, copyFromId: draftCampaignId },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });

      expect(output.success).toBe(false);
      expect(output.error).toContain('not both');
    });

    it('should cancel a scheduled campaign back to draft', async () => {
      const output = await executeToolThroughMcp({
        toolName: 'cancel_campaign',
        toolArguments: { id: scheduledCampaignId },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });

      expect(output).toMatchObject({
        success: true,
        result: { id: scheduledCampaignId, canceledMessageCount: 0 },
      });
      expect((await readCampaign(scheduledCampaignId)).status).toBe('DRAFT');
    });

    it('should refuse to cancel a draft campaign', async () => {
      const output = await executeToolThroughMcp({
        toolName: 'cancel_campaign',
        toolArguments: { id: draftCampaignId },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });

      expect(output.success).toBe(false);
      expect(output.error).toContain('neither scheduled nor sending');
    });

    it('should not offer cancel_campaign to an API key, which acts for no workspace member', async () => {
      const output = await executeToolThroughMcp({
        toolName: 'cancel_campaign',
        toolArguments: { id: draftCampaignId },
        token: API_KEY_ACCESS_TOKEN,
      });

      expect(output).toMatchObject({
        success: false,
        message: 'Tool "cancel_campaign" not found',
      });
    });
  });

  describe('message lists', () => {
    it('should duplicate a message list with its members', async () => {
      const output = await executeToolThroughMcp<{
        id: string;
        name: string;
        memberCount: number;
      }>({
        toolName: 'duplicate_message_list',
        toolArguments: { id: listId },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });

      expect(output).toMatchObject({
        success: true,
        result: { name: 'Management list (Copy)', memberCount: 1 },
      });

      jestExpectToBeDefined(output.result);
      recordsToDestroy.push({
        objectMetadataSingularName: 'messageList',
        recordId: output.result.id,
      });
    });

    it('should queue adding the people matching a filter', async () => {
      const output = await executeToolThroughMcp<{
        messageListId: string;
        jobId: string;
      }>({
        toolName: 'create_message_list_members',
        toolArguments: {
          messageListId: listId,
          personFilter: { id: { in: [personId] } },
        },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });

      expect(output).toMatchObject({
        success: true,
        result: { messageListId: listId, jobId: expect.any(String) },
      });
    });

    it('should ask for exactly one source of people', async () => {
      const output = await executeToolThroughMcp({
        toolName: 'create_message_list_members',
        toolArguments: { messageListId: listId },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });

      expect(output).toMatchObject({
        success: false,
        error: 'Give exactly one of personFilter or viewId',
      });
    });
  });

  describe('suppressions and unsubscribe topics', () => {
    it('should create, rename and delete an unsubscribe topic', async () => {
      const created = await executeToolThroughMcp<{ id: string }>({
        toolName: 'save_unsubscribe_topic',
        toolArguments: { name: 'Product updates', visibility: 'PUBLIC' },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });

      expect(created).toMatchObject({
        success: true,
        result: { name: 'Product updates', visibility: 'PUBLIC' },
      });

      const unsubscribeTopicId = created.result?.id;

      jestExpectToBeDefined(unsubscribeTopicId);

      const updated = await executeToolThroughMcp({
        toolName: 'save_unsubscribe_topic',
        toolArguments: { id: unsubscribeTopicId, name: 'Release notes' },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });

      expect(updated).toMatchObject({
        success: true,
        result: { name: 'Release notes', visibility: 'PUBLIC' },
      });

      const listed = await executeToolThroughMcp<{
        unsubscribeTopics: { id: string; name: string }[];
      }>({
        toolName: 'list_unsubscribe_topics',
        toolArguments: {},
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });

      expect(listed.result?.unsubscribeTopics).toContainEqual(
        expect.objectContaining({
          id: unsubscribeTopicId,
          name: 'Release notes',
        }),
      );

      const deleted = await executeToolThroughMcp({
        toolName: 'delete_unsubscribe_topic',
        toolArguments: { id: unsubscribeTopicId },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });

      expect(deleted.success).toBe(true);
    });

    it('should suppress an address and remove the suppression again', async () => {
      const emailAddress = `mcp-unsubscribed-${v4()}@example.com`;

      const created = await executeToolThroughMcp<{
        id: string;
        reason: string;
      }>({
        toolName: 'create_campaign_suppression',
        toolArguments: { emailAddress },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });

      expect(created).toMatchObject({
        success: true,
        result: { emailAddress, reason: 'UNSUBSCRIBE' },
      });

      const deleted = await executeToolThroughMcp({
        toolName: 'delete_campaign_suppression',
        toolArguments: { id: created.result?.id },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });

      expect(deleted.success).toBe(true);

      const listed = await executeToolThroughMcp<{ totalCount: number }>({
        toolName: 'list_campaign_suppressions',
        toolArguments: { searchTerm: emailAddress },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });

      expect(listed.result?.totalCount).toBe(0);
    });

    it('should not let a member without the workspace settings permission suppress an address', async () => {
      const output = await executeToolThroughMcp({
        toolName: 'create_campaign_suppression',
        toolArguments: { emailAddress: `mcp-member-${v4()}@example.com` },
        token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      });

      expect(output).toMatchObject({
        success: false,
        message:
          'Tool "create_campaign_suppression" needs the "Workspace" permission',
      });
    });
  });
});
