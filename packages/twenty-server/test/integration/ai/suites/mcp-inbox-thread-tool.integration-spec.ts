import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import { createOneOperationFactory } from 'test/integration/graphql/utils/create-one-operation-factory.util';
import { findOneOperationFactory } from 'test/integration/graphql/utils/find-one-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { destroyInboxThread } from 'test/integration/utils/destroy-inbox-thread.util';

type InboxThreadToolResult = {
  id: string;
  title: string | null;
  avatar: Record<string, unknown> | null;
};

const readThread = async (threadId: string) => {
  const response = await makeGraphqlApiRequest(
    findOneOperationFactory({
      objectMetadataSingularName: 'inboxThread',
      gqlFields: 'id title avatar { iconName iconColor emoji backgroundColor }',
      filter: { id: { eq: threadId } },
    }),
  );

  return response.body.data.inboxThread;
};

describe('MCP inbox thread tool (integration)', () => {
  let threadId: string;

  beforeAll(async () => {
    const response = await makeGraphqlApiRequest(
      createOneOperationFactory({
        objectMetadataSingularName: 'inboxThread',
        gqlFields: 'id',
        data: { title: 'MCP inbox thread tool' },
      }),
    );

    threadId = response.body.data.createInboxThread.id;
  });

  afterAll(async () => {
    await destroyInboxThread({ threadId });
  });

  it('should rename a thread and switch its avatar from an icon to an emoji', async () => {
    const withIcon = await executeToolThroughMcp<InboxThreadToolResult>({
      toolName: 'update_inbox_thread',
      toolArguments: {
        id: threadId,
        title: 'Renamed through MCP',
        avatar: {
          iconName: 'IconRocket',
          iconColor: 'blue',
          backgroundColor: 'green',
        },
      },
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    expect(withIcon).toMatchObject({
      success: true,
      result: {
        id: threadId,
        title: 'Renamed through MCP',
        avatar: { iconName: 'IconRocket', iconColor: 'blue' },
      },
    });

    const withEmoji = await executeToolThroughMcp<InboxThreadToolResult>({
      toolName: 'update_inbox_thread',
      toolArguments: { id: threadId, avatar: { emoji: '🚀' } },
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    expect(withEmoji.success).toBe(true);
    expect(await readThread(threadId)).toMatchObject({
      title: 'Renamed through MCP',
      avatar: {
        iconName: null,
        iconColor: 'blue',
        emoji: '🚀',
        backgroundColor: 'green',
      },
    });
  });

  it('should refuse a member the thread is not shared with', async () => {
    const before = await readThread(threadId);

    const refused = await executeToolThroughMcp({
      toolName: 'update_inbox_thread',
      toolArguments: { id: threadId, title: 'Renamed by another member' },
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    expect(refused.success).toBe(false);
    expect(await readThread(threadId)).toEqual(before);
  });
});
