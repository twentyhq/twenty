import { randomUUID } from 'node:crypto';

import request from 'supertest';
import { callMcpTool } from 'test/integration/graphql/suites/application-role-intersection/utils/call-mcp-tool.util';
import { getMcpToolCatalog } from 'test/integration/graphql/suites/application-role-intersection/utils/get-mcp-tool-catalog.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { ToolCategory } from 'twenty-shared/ai';
import { FeatureFlagKey } from 'twenty-shared/types';

const AGENT_WRITE_PERMISSION_LABEL_BY_TOOL_NAME = {
  create_agent: 'Create private agents',
  update_agent: 'Edit agents',
  delete_agent: 'Delete agents',
};

const AGENT_TOOL_NAMES = [
  'list_agents',
  ...Object.keys(AGENT_WRITE_PERMISSION_LABEL_BY_TOOL_NAME),
  'run_agent',
];

type AgentSummary = {
  id: string;
  label: string;
  prompt: string;
  triggers: {
    id: string;
    type: string;
    isActive: boolean;
    instructions: string | null;
    conversation?: { scope: string };
    settings: Record<string, unknown>;
  }[];
};

type ToolPayload<TResult> = {
  success: boolean;
  message: string;
  result?: TResult;
  error?: string;
};

const baseUrl = `http://localhost:${APP_PORT}`;

const executeTool = async <TResult>(
  toolName: string,
  args: Record<string, unknown>,
): Promise<ToolPayload<TResult>> => {
  const response = await request(baseUrl)
    .post('/mcp')
    .set('Authorization', `Bearer ${API_KEY_ACCESS_TOKEN}`)
    .set('Content-Type', 'application/json')
    .set('Accept', 'application/json')
    .send(
      JSON.stringify({
        jsonrpc: '2.0',
        method: 'tools/call',
        id: `call-${randomUUID()}`,
        params: {
          name: 'execute_tool',
          arguments: { toolName, arguments: args },
        },
      }),
    )
    .expect(200);

  const text = response.body.result?.content?.[0]?.text;

  jestExpectToBeDefined(text);

  return JSON.parse(text) as ToolPayload<TResult>;
};

const listAgentIds = async (): Promise<string[]> => {
  const payload = await executeTool<{ agents: AgentSummary[] }>(
    'list_agents',
    {},
  );

  expect(payload.success).toBe(true);

  return (payload.result?.agents ?? []).map((agent) => agent.id);
};

const expectToolRefused = async ({
  toolName,
  token,
  refusal,
}: {
  toolName: string;
  token: string;
  refusal: string;
}) => {
  const result = await callMcpTool({
    toolName: 'execute_tool',
    toolArguments: { toolName, arguments: {} },
    token,
  });

  expect(result.isError).toBe(true);
  expect(JSON.parse(result.content[0].text)).toMatchObject({
    success: false,
    message: expect.stringContaining(`Tool "${toolName}" ${refusal}`),
  });
};

const setAiChatInboxEnabled = (value: boolean) =>
  updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
    value,
    expectToFail: false,
  });

describe('MCP agent tools (integration)', () => {
  const createdAgentIds: string[] = [];

  afterAll(async () => {
    for (const id of createdAgentIds) {
      await executeTool('delete_agent', { id });
    }
  });

  it('should describe the agent tools to the model', async () => {
    const result = await callMcpTool({
      toolName: 'learn_tools',
      toolArguments: { toolNames: AGENT_TOOL_NAMES },
      token: API_KEY_ACCESS_TOKEN,
    });

    expect(result.isError).toBe(false);

    const payload = JSON.parse(result.content[0].text);

    expect(payload.notFound).toEqual([]);
    expect(payload.tools).toMatchSnapshot();
  });

  it('should list the agent tools in the catalog', async () => {
    const catalog = await getMcpToolCatalog({ token: API_KEY_ACCESS_TOKEN });

    expect(catalog[ToolCategory.AGENT]?.map(({ name }) => name)).toEqual(
      AGENT_TOOL_NAMES,
    );
  });

  it('creates an agent with triggers, updates it and deletes it', async () => {
    const created = await executeTool<AgentSummary>('create_agent', {
      label: `Deal watcher ${randomUUID().slice(0, 8)}`,
      prompt: 'Keep an eye on new deals and write a short note about them.',
      triggers: [
        {
          type: 'DATABASE_EVENT',
          instructions: 'Write a note about the new opportunity.',
          settings: { eventName: 'opportunity.created' },
        },
        {
          type: 'CRON',
          conversation: { scope: 'TRIGGER' },
          settings: { pattern: '0 9 * * 1' },
        },
      ],
    });

    expect(created.success).toBe(true);
    jestExpectToBeDefined(created.result);

    const agent = created.result;

    createdAgentIds.push(agent.id);

    expect(agent.triggers).toHaveLength(2);
    expect(agent.triggers[0]).toMatchObject({
      type: 'DATABASE_EVENT',
      isActive: true,
      instructions: 'Write a note about the new opportunity.',
      settings: { eventName: 'opportunity.created' },
    });
    expect(agent.triggers[0].conversation).toBeUndefined();
    expect(agent.triggers[1]).toMatchObject({
      type: 'CRON',
      conversation: { scope: 'TRIGGER' },
    });
    expect(await listAgentIds()).toContain(agent.id);

    const [databaseEventTrigger] = agent.triggers;

    const updated = await executeTool<AgentSummary>('update_agent', {
      id: agent.id,
      prompt: 'Summarize new deals.',
      triggers: [{ ...databaseEventTrigger, isActive: false }],
    });

    expect(updated.success).toBe(true);
    expect(updated.result?.prompt).toBe('Summarize new deals.');
    expect(updated.result?.triggers).toEqual([
      { ...databaseEventTrigger, isActive: false },
    ]);

    const deleted = await executeTool('delete_agent', { id: agent.id });

    expect(deleted.success).toBe(true);
    createdAgentIds.splice(createdAgentIds.indexOf(agent.id), 1);
    expect(await listAgentIds()).not.toContain(agent.id);
  });

  it('reports invalid triggers instead of creating the agent', async () => {
    const created = await executeTool<AgentSummary>('create_agent', {
      label: `Broken schedule ${randomUUID().slice(0, 8)}`,
      prompt: 'Never runs.',
      triggers: [{ type: 'CRON', settings: { pattern: 'every monday' } }],
    });

    if (created.success && created.result) {
      createdAgentIds.push(created.result.id);
    }

    expect(created.success).toBe(false);
    expect(created.error).toContain('cron');
  });

  it('refuses to run an agent that does not exist', async () => {
    const run = await executeTool('run_agent', {
      agentId: randomUUID(),
      input: 'Summarise the open deals.',
    });

    expect(run.success).toBe(false);
    expect(run.error).toContain('not found');
  });

  // The member's canAccessAllTools grants AI but not AI_SETTINGS, a settings flag
  describe('for a member without AI_SETTINGS', () => {
    it('should list only the agent tools that change no agent', async () => {
      const catalog = await getMcpToolCatalog({
        token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      });

      expect(catalog[ToolCategory.AGENT]?.map(({ name }) => name)).toEqual([
        'list_agents',
        'run_agent',
      ]);
    });

    it('should list the agents', async () => {
      const result = await callMcpTool({
        toolName: 'execute_tool',
        toolArguments: { toolName: 'list_agents', arguments: {} },
        token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      });

      expect(result.isError).toBe(false);
      expect(JSON.parse(result.content[0].text)).toMatchObject({
        success: true,
      });
    });

    it.each(Object.entries(AGENT_WRITE_PERMISSION_LABEL_BY_TOOL_NAME))(
      'should refuse %s',
      async (toolName, permissionLabel) => {
        await expectToolRefused({
          toolName,
          token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
          refusal: `needs the "${permissionLabel}" permission`,
        });
      },
    );
  });

  // The seeded guest role cannot access tools, so it lacks AI
  describe('for a guest without AI', () => {
    it('should hide the agent category from the catalog', async () => {
      const catalog = await getMcpToolCatalog({
        token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
      });

      expect(Object.keys(catalog)).not.toContain(ToolCategory.AGENT);
    });

    it.each(AGENT_TOOL_NAMES)('should refuse %s', async (toolName) => {
      await expectToolRefused({
        toolName,
        token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
        refusal:
          toolName === 'run_agent'
            ? 'needs the "Run agents"'
            : 'needs the "See agents"',
      });
    });
  });

  describe('with the AI chat inbox disabled', () => {
    beforeAll(async () => {
      await setAiChatInboxEnabled(false);
    });

    afterAll(async () => {
      await setAiChatInboxEnabled(true);
    });

    it('should hide the agent category from the catalog', async () => {
      const catalog = await getMcpToolCatalog({ token: API_KEY_ACCESS_TOKEN });

      expect(Object.keys(catalog)).not.toContain(ToolCategory.AGENT);
    });

    it('should report the agent tools as not found, with no permission to ask for', async () => {
      const result = await callMcpTool({
        toolName: 'learn_tools',
        toolArguments: { toolNames: AGENT_TOOL_NAMES },
        token: API_KEY_ACCESS_TOKEN,
      });
      const payload = JSON.parse(result.content[0].text);

      expect(payload.notFound).toEqual(AGENT_TOOL_NAMES);
      expect(payload.permissionDenied).toBeUndefined();
    });

    it.each(AGENT_TOOL_NAMES)('should refuse %s', async (toolName) => {
      await expectToolRefused({
        toolName,
        token: API_KEY_ACCESS_TOKEN,
        refusal: 'not found',
      });
    });
  });
});
