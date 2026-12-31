import { randomUUID } from 'node:crypto';

import { buildAiRunToolContext } from 'test/integration/ai/utils/build-ai-run-tool-context.util';
import {
  answerWith,
  mockScriptedAiModel,
  SCRIPTED_MODEL_USAGE,
} from 'test/integration/ai/utils/mock-scripted-ai-model.util';
import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import { createOneAgent } from 'test/integration/metadata/suites/agent/utils/create-one-agent.util';
import { deleteOneAgent } from 'test/integration/metadata/suites/agent/utils/delete-one-agent.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import {
  type ApplicationWithVariable,
  setupApplicationWithVariable,
} from 'test/integration/metadata/suites/application/utils/setup-application-with-variable.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { saveRole } from 'test/integration/metadata/suites/role/utils/save-role.util';
import {
  type FakeMcpServer,
  startFakeMcpServer,
} from 'test/integration/metadata/suites/utils/mcp-server-fake-server.util';
import {
  createMcpServer,
  deleteMcpServer,
} from 'test/integration/metadata/suites/utils/mcp-server-test.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { updateConfigVariable } from 'test/integration/twenty-config/utils/update-config-variable.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { type AgentHumanReview } from 'twenty-shared/ai';
import { FeatureFlagKey, FieldActorSource } from 'twenty-shared/types';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';

import { type AgentRunPersonaService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-persona.service';
import { type AgentRunTurnService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-turn.service';
import { type ConfiguredAgentRunPersonaSpec } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-spec.type';
import { isAgentRunReviewed } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/is-agent-run-reviewed.util';
import { type AgentToolLoadingStrategy } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-tool-loading-strategy.type';
import { type WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { McpServerEntity } from 'src/engine/metadata-modules/mcp-server/entities/mcp-server.entity';
import { type McpServerToolCallService } from 'src/engine/metadata-modules/mcp-server/services/mcp-server-tool-call.service';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

type ToolCall = { toolName: string; input: Record<string, unknown> };

const workspaceId = SEED_APPLE_WORKSPACE_ID;
const suffix = randomUUID().slice(0, 8);
const grantedServerName = `granted_${suffix}`;
const otherServerName = `other_${suffix}`;
const searchToolName = `mcp__${grantedServerName}__search_docs`;
const deleteToolName = `mcp__${grantedServerName}__delete_page`;
const otherSearchToolName = `mcp__${otherServerName}__search_docs`;

const setMcpServersEnabled = (value: boolean) =>
  updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_MCP_SERVERS_ENABLED,
    value,
    expectToFail: false,
  });

const executeTool = (
  toolName: string,
  toolArguments: Record<string, unknown>,
): ToolCall => ({
  toolName: 'execute_tool',
  input: { toolName, arguments: toolArguments },
});

describe('MCP server tools of an agent run (integration)', () => {
  let fakeMcpServer: FakeMcpServer;
  let otherApplication: ApplicationWithVariable;
  let customApplicationId: string;
  let customApplicationUniversalIdentifier: string;
  let callToolSpy: jest.SpyInstance;
  let grantedAgentId: string;
  let reviewedAgentId: string;
  let ungrantedAgentId: string;
  const mcpServerIds: string[] = [];
  const agentIds: string[] = [];
  const roleIds: string[] = [];

  const createServer = async (name: string) => {
    const response = await createMcpServer({
      name,
      label: name,
      url: fakeMcpServer.url,
    });

    expect(response.body.errors).toBeUndefined();
    mcpServerIds.push(response.body.data.createMcpServer.id);

    return response.body.data.createMcpServer;
  };

  const createAgentWithApplications = async (
    applicationUniversalIdentifiers: string[],
    humanReview: AgentHumanReview | null = null,
  ): Promise<string> => {
    const roleUniversalIdentifier = randomUUID();
    const { data: roleData } = await saveRole({
      expectToFail: false,
      input: {
        universalIdentifier: roleUniversalIdentifier,
        label: `MCP agent ${roleUniversalIdentifier}`,
        canBeAssignedToAgents: true,
        recordsPermissions: { canReadAllRecords: true, objects: [] },
        applicationPermissions: applicationUniversalIdentifiers.map(
          (applicationUniversalIdentifier) => ({
            applicationUniversalIdentifier,
            canAccessApplication: true,
          }),
        ),
      },
    });

    roleIds.push(roleData.saveRole.id);

    const { data: agentData } = await createOneAgent({
      expectToFail: false,
      input: {
        label: `MCP agent ${roleUniversalIdentifier}`,
        prompt: 'Search the docs',
        modelId: TEST_AI_MODEL_ID,
        roleId: roleData.saveRole.id,
        humanReview,
      },
    });

    agentIds.push(agentData.createOneAgent.id);

    return agentData.createOneAgent.id;
  };

  const runAgent = async ({
    spec,
    toolLoadingStrategy,
    canAskHumans = false,
    isDelegatorReviewed,
    toolCall,
  }: {
    spec: ConfiguredAgentRunPersonaSpec;
    toolLoadingStrategy: AgentToolLoadingStrategy;
    canAskHumans?: boolean;
    isDelegatorReviewed?: boolean;
    toolCall?: ToolCall;
  }) => {
    let prompt = '';
    const offeredToolNamesByCall = mockScriptedAiModel(
      ({ callIndex, options }) => {
        prompt = JSON.stringify(options.prompt);

        if (callIndex > 0 || !isDefined(toolCall)) {
          return answerWith('Done');
        }

        return {
          content: [
            {
              type: 'tool-call',
              toolCallId: 'call-1',
              toolName: toolCall.toolName,
              input: JSON.stringify(toolCall.input),
            },
          ],
          finishReason: { unified: 'tool-calls', raw: undefined },
          usage: SCRIPTED_MODEL_USAGE,
        };
      },
    );
    const persona = await getAppProviderByClassName<AgentRunPersonaService>(
      'AgentRunPersonaService',
    ).resolveOrThrow({ workspaceId, spec });
    const { authContext } = await buildAiRunToolContext({
      // what a triggered agent runs as
      authority: { type: 'application' },
      agentId: spec.agentId ?? undefined,
    });

    assertIsDefinedOrThrow(authContext);

    const turnInput = {
      persona,
      turnId: randomUUID(),
      writer: { write: jest.fn(), merge: jest.fn(), onError: undefined },
      messages: [{ role: 'user' as const, content: 'Search the docs' }],
      baseSystemPrompt: 'You are an agent.',
      workspaceId,
      executionContext: {
        authContext,
        turnCreatedBy: {
          source: FieldActorSource.AGENT,
          workspaceMemberId: null,
          name: 'MCP agent',
          context: {},
        },
        userWorkspaceId: null,
      },
      toolLoadingStrategy,
      canAskHumans,
      isReviewed: isAgentRunReviewed({
        persona,
        capabilities: { canAskHumans, isDelegatorReviewed },
      }),
    };
    const agentRunTurnService = getAppProviderByClassName<AgentRunTurnService>(
      'AgentRunTurnService',
    );
    const { steps, isPaused } = await agentRunTurnService.completeTurn({
      ...turnInput,
      responseFormat: undefined,
      started: await agentRunTurnService.startTurn(turnInput),
    });

    return {
      offeredToolNames: offeredToolNamesByCall[0],
      prompt,
      toolOutput: steps[0].toolResults[0]?.output,
      isPaused,
    };
  };

  beforeAll(async () => {
    await setMcpServersEnabled(true);
    await updateConfigVariable({
      input: {
        key: 'OUTBOUND_HTTP_ALLOWED_INTERNAL_HOSTS',
        value: ['127.0.0.1'],
      },
    });
    fakeMcpServer = await startFakeMcpServer({ isDeletePageOffered: true });
    otherApplication = await setupApplicationWithVariable({
      name: `Other MCP application ${suffix}`,
      variableKey: 'OTHER',
    });

    ({ applicationId: customApplicationId } =
      await createServer(grantedServerName));

    const { id: otherServerId } = await createServer(otherServerName);

    await getCoreRepository<McpServerEntity>(McpServerEntity).update(
      { id: otherServerId },
      { applicationId: otherApplication.id },
    );
    await getAppProviderByClassName<WorkspaceManyOrAllFlatEntityMapsCacheService>(
      'WorkspaceManyOrAllFlatEntityMapsCacheService',
    ).invalidateFlatEntityMaps({
      workspaceId,
      flatMapsKeys: ['flatMcpServerMaps'],
    });

    [{ universalIdentifier: customApplicationUniversalIdentifier }] =
      await global.testDataSource.query(
        `SELECT "universalIdentifier" FROM core.application WHERE id = $1`,
        [customApplicationId],
      );

    grantedAgentId = await createAgentWithApplications([
      customApplicationUniversalIdentifier,
    ]);
    reviewedAgentId = await createAgentWithApplications(
      [customApplicationUniversalIdentifier],
      {
        reviewer: {
          type: 'WORKSPACE_MEMBER',
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
        },
      },
    );
    ungrantedAgentId = await createAgentWithApplications([]);
  }, 120000);

  beforeEach(() => {
    callToolSpy = jest.spyOn(
      getAppProviderByClassName<McpServerToolCallService>(
        'McpServerToolCallService',
      ),
      'callTool',
    );
  });

  afterEach(() => jest.restoreAllMocks());

  afterAll(async () => {
    for (const id of agentIds) {
      await deleteOneAgent({ expectToFail: false, input: { id } });
    }
    for (const idToDelete of roleIds) {
      await deleteOneRole({ expectToFail: false, input: { idToDelete } });
    }
    for (const id of mcpServerIds) {
      await deleteMcpServer({ id });
    }
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: otherApplication.universalIdentifier,
    });
    await fakeMcpServer.close();
    await updateConfigVariable({
      input: { key: 'OUTBOUND_HTTP_ALLOWED_INTERNAL_HOSTS', value: [] },
    });
  });

  it('lists and runs the tools of the granted application only', async () => {
    const { prompt, toolOutput } = await runAgent({
      spec: { agentId: grantedAgentId },
      toolLoadingStrategy: 'lazy',
      toolCall: executeTool(searchToolName, { query: 'invoices' }),
    });

    expect(prompt).toContain(searchToolName);
    expect(prompt).not.toContain(otherSearchToolName);
    expect(toolOutput).toMatchObject({
      success: true,
      result: { content: [{ type: 'text', text: 'results for invoices' }] },
    });
  });

  it('sends them to an agent that is given its tools upfront', async () => {
    const { offeredToolNames } = await runAgent({
      spec: { agentId: grantedAgentId },
      toolLoadingStrategy: 'preload',
    });

    expect(offeredToolNames).toContain(searchToolName);
    expect(offeredToolNames).not.toContain(otherSearchToolName);
  });

  it.each([
    ['grants the application', true],
    ['does not grant it', false],
  ])('follows the scope of an inline agent that %s', async (_, isGranted) => {
    const { offeredToolNames } = await runAgent({
      spec: {
        agentId: null,
        inlineConfig: {
          instructions: 'Search the docs',
          modelId: TEST_AI_MODEL_ID,
          modelConfiguration: null,
          promptCacheKey: 'mcp-agent-test',
          applicationId: customApplicationId,
          scope: {
            recordsPermissions: { canReadAllRecords: true },
            applicationPermissions: isGranted
              ? [
                  {
                    applicationUniversalIdentifier:
                      customApplicationUniversalIdentifier,
                    canAccessApplication: true,
                  },
                ]
              : [],
          },
        },
      },
      toolLoadingStrategy: 'preload',
    });

    expect(offeredToolNames.filter((name) => name.startsWith('mcp__'))).toEqual(
      isGranted ? expect.arrayContaining([searchToolName]) : [],
    );
    expect(offeredToolNames).not.toContain(otherSearchToolName);
  });

  it('keeps them from an agent without the grant', async () => {
    const { prompt, toolOutput } = await runAgent({
      spec: { agentId: ungrantedAgentId },
      toolLoadingStrategy: 'lazy',
    });

    expect(prompt).not.toContain('mcp__');
    expect(toolOutput).toBeUndefined();

    const { toolOutput: refusedOutput } = await runAgent({
      spec: { agentId: ungrantedAgentId },
      toolLoadingStrategy: 'lazy',
      toolCall: executeTool(searchToolName, { query: 'invoices' }),
    });

    expect(refusedOutput).toMatchObject({ success: false });
    expect(callToolSpy).not.toHaveBeenCalled();
  });

  it('keeps them from every agent while the feature is off', async () => {
    await setMcpServersEnabled(false);

    try {
      const { prompt } = await runAgent({
        spec: { agentId: grantedAgentId },
        toolLoadingStrategy: 'lazy',
      });

      expect(prompt).not.toContain('mcp__');
    } finally {
      await setMcpServersEnabled(true);
    }
  });

  it('runs a tool that may change data for an agent without a reviewer', async () => {
    const { offeredToolNames, toolOutput, isPaused } = await runAgent({
      spec: { agentId: grantedAgentId },
      toolLoadingStrategy: 'lazy',
      toolCall: executeTool(deleteToolName, { pageId: 'page-1' }),
    });

    expect(offeredToolNames).not.toContain('propose_tool_call');
    expect(toolOutput).toMatchObject({ success: true });
    expect(isPaused).toBe(false);
    expect(callToolSpy).toHaveBeenCalledTimes(1);
    expect(callToolSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        toolName: 'delete_page',
        toolArguments: { pageId: 'page-1' },
      }),
    );
  });

  it.each([
    ['its own reviewer', () => ({ spec: { agentId: reviewedAgentId } })],
    [
      'the reviewer of the run that handed it the work',
      () => ({ spec: { agentId: grantedAgentId }, isDelegatorReviewed: true }),
    ],
  ])(
    'refuses a tool that may change data to a run that cannot ask %s',
    async (_, getRun) => {
      const { toolOutput, isPaused } = await runAgent({
        ...getRun(),
        toolLoadingStrategy: 'lazy',
        toolCall: executeTool(deleteToolName, { pageId: 'page-1' }),
      });

      expect(toolOutput).toMatchObject({
        success: false,
        error: expect.stringContaining('cannot ask its reviewer'),
      });
      expect(JSON.stringify(toolOutput)).not.toContain('propose_tool_call');
      expect(isPaused).toBe(false);
      expect(callToolSpy).not.toHaveBeenCalled();
    },
  );

  it('points an agent with a reviewer to a proposal instead of running the tool', async () => {
    const { toolOutput } = await runAgent({
      spec: { agentId: reviewedAgentId },
      toolLoadingStrategy: 'lazy',
      canAskHumans: true,
      toolCall: executeTool(deleteToolName, { pageId: 'page-1' }),
    });

    expect(toolOutput).toMatchObject({
      success: false,
      error: expect.stringContaining('propose_tool_call'),
    });
    expect(callToolSpy).not.toHaveBeenCalled();
  });

  it.each(['lazy', 'preload'] as const)(
    'waits for the reviewer once the agent proposed the call (%s tools)',
    async (toolLoadingStrategy) => {
      const { toolOutput, isPaused } = await runAgent({
        spec: { agentId: reviewedAgentId },
        toolLoadingStrategy,
        canAskHumans: true,
        toolCall: {
          toolName: 'propose_tool_call',
          input: {
            toolName: deleteToolName,
            arguments: { pageId: 'page-1' },
            summary: 'Delete the outdated page',
          },
        },
      });

      expect(toolOutput).toMatchObject({
        success: true,
        result: {
          status: 'pending',
          proposal: {
            toolName: deleteToolName,
            arguments: { pageId: 'page-1' },
          },
        },
      });
      expect(isPaused).toBe(true);
      expect(callToolSpy).not.toHaveBeenCalled();
    },
  );
});
