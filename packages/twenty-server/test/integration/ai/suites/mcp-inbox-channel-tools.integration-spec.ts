import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import { callMcpTool } from 'test/integration/graphql/suites/application-role-intersection/utils/call-mcp-tool.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { STANDARD_AGENT_CHAT_CHANNEL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-agent-chat-channel.constant';

const INBOX_CHANNEL_TOOL_NAMES = [
  'list_inbox_channels',
  'create_inbox_channel',
  'update_inbox_channel',
  'delete_inbox_channel',
];

const CHANNEL_NAME_PREFIX = 'MCP inbox channel tools';

type InboxChannelSummary = {
  id: string;
  name: string;
  roleIds: string[];
  isAccessible?: boolean;
};

type InboxChannelList = {
  channels: InboxChannelSummary[];
  assignableRoles?: { id: string; label: string }[];
};

const listChannelsThroughMcp = (token: string) =>
  executeToolThroughMcp<InboxChannelList>({
    toolName: 'list_inbox_channels',
    toolArguments: {},
    token,
  });

const deleteChannelThroughMcp = (id: string) =>
  executeToolThroughMcp({
    toolName: 'delete_inbox_channel',
    toolArguments: { id },
    token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
  });

describe('MCP inbox channel tools (integration)', () => {
  afterAll(async () => {
    const list = await listChannelsThroughMcp(APPLE_JANE_ADMIN_ACCESS_TOKEN);
    const leakedChannels = (list.result?.channels ?? []).filter(({ name }) =>
      name.startsWith(CHANNEL_NAME_PREFIX),
    );

    for (const { id } of leakedChannels) {
      await deleteChannelThroughMcp(id);
    }
  });

  it('should describe the inbox channel tools to the model', async () => {
    const result = await callMcpTool({
      toolName: 'learn_tools',
      toolArguments: { toolNames: INBOX_CHANNEL_TOOL_NAMES },
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    expect(result.isError).toBe(false);

    const payload = JSON.parse(result.content[0].text);

    expect(payload.notFound).toEqual([]);
  });

  it('should create, open to a role, rename and delete a channel', async () => {
    const list = await listChannelsThroughMcp(APPLE_JANE_ADMIN_ACCESS_TOKEN);
    const roleId = list.result?.assignableRoles?.[0]?.id;

    jestExpectToBeDefined(roleId);

    const created = await executeToolThroughMcp<InboxChannelSummary>({
      toolName: 'create_inbox_channel',
      toolArguments: { name: `${CHANNEL_NAME_PREFIX} triage` },
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    expect(created).toMatchObject({
      success: true,
      result: { name: `${CHANNEL_NAME_PREFIX} triage`, roleIds: [] },
    });

    const channelId = created.result?.id;

    jestExpectToBeDefined(channelId);

    const updated = await executeToolThroughMcp<InboxChannelSummary>({
      toolName: 'update_inbox_channel',
      toolArguments: {
        id: channelId,
        name: `${CHANNEL_NAME_PREFIX} support`,
        roleIds: [roleId],
      },
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    expect(updated).toMatchObject({
      success: true,
      result: {
        id: channelId,
        name: `${CHANNEL_NAME_PREFIX} support`,
        roleIds: [roleId],
      },
    });

    expect(await deleteChannelThroughMcp(channelId)).toMatchObject({
      success: true,
      result: { deletedId: channelId },
    });

    const remaining = await listChannelsThroughMcp(
      APPLE_JANE_ADMIN_ACCESS_TOKEN,
    );

    expect(remaining.result?.channels.map(({ id }) => id)).not.toContain(
      channelId,
    );
  });

  // The seeded member role holds no settings flag, so it cannot manage channels
  it('should keep channel management to callers with AI settings', async () => {
    const list = await listChannelsThroughMcp(APPLE_JONY_MEMBER_ACCESS_TOKEN);

    expect(list.result?.assignableRoles).toBeUndefined();

    const created = await executeToolThroughMcp({
      toolName: 'create_inbox_channel',
      toolArguments: { name: `${CHANNEL_NAME_PREFIX} member channel` },
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    expect(created.success).toBe(false);

    const adminList = await listChannelsThroughMcp(
      APPLE_JANE_ADMIN_ACCESS_TOKEN,
    );

    expect(adminList.result?.channels.map(({ name }) => name)).not.toContain(
      `${CHANNEL_NAME_PREFIX} member channel`,
    );
  });

  it('should refuse to delete a standard channel', async () => {
    const [{ id: generalChannelId }] = await global.testDataSource.query(
      `SELECT id FROM core."inboxChannel" WHERE "universalIdentifier" = $1 AND "workspaceId" = $2`,
      [
        STANDARD_AGENT_CHAT_CHANNEL.general.universalIdentifier,
        SEED_APPLE_WORKSPACE_ID,
      ],
    );

    expect(await deleteChannelThroughMcp(generalChannelId)).toMatchObject({
      success: false,
    });

    const list = await listChannelsThroughMcp(APPLE_JANE_ADMIN_ACCESS_TOKEN);

    expect(list.result?.channels.map(({ id }) => id)).toContain(
      generalChannelId,
    );
  });
});
