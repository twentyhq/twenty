import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { AgentRunTurnService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-turn.service';
import { type ResolvedAgentRunPersona } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/resolved-agent-run-persona.type';

const WORKSPACE_ID = 'workspace-id';
const AGENT_APPLICATION = { id: 'agent-application-id', deletedAt: null };
const API_KEY_AUTH_CONTEXT = {
  type: 'apiKey',
  workspace: { id: WORKSPACE_ID },
  apiKey: { id: 'api-key-id' },
};

const PERSONA: ResolvedAgentRunPersona = {
  type: 'agent',
  agentId: 'agent-id',
  application: AGENT_APPLICATION as FlatApplication,
  instructions: 'Answer',
  modelId: 'model-id',
  modelConfiguration: null,
  responseFormat: null,
  promptCacheKey: 'prompt-cache-key',
  permissions: { scope: null, explicitObjectGrants: {} },
};

describe('AgentRunTurnService', () => {
  it("offers the tools of an API key run as the agent's application", async () => {
    const start = jest.fn().mockRejectedValue(new Error('turn not started'));
    const service = new AgentRunTurnService(
      { start } as never,
      { assertAiExecutionAllowed: jest.fn() } as never,
      {
        resolveRunAuthContext: jest
          .fn()
          .mockResolvedValue(API_KEY_AUTH_CONTEXT),
      } as never,
      {} as never,
      { findOneBy: jest.fn().mockResolvedValue({ id: WORKSPACE_ID }) } as never,
    );

    await expect(
      service.startTurn({
        persona: PERSONA,
        responseFormat: null,
        messages: [{ id: 'message-id', role: 'user', parts: [] }],
        baseSystemPrompt: 'Base',
        workspaceId: WORKSPACE_ID,
        threadId: 'thread-id',
        executionContext: { authContext: API_KEY_AUTH_CONTEXT } as never,
      } as never),
    ).rejects.toThrow('turn not started');

    expect(start.mock.calls[0][0].toolset.registryAccess.toolContext).toEqual(
      expect.objectContaining({
        authContext: API_KEY_AUTH_CONTEXT,
        application: AGENT_APPLICATION,
      }),
    );
  });
});
