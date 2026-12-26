import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type AgentRunService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run.service';
import { RunAgentTool } from 'src/engine/metadata-modules/ai/ai-agent-execution/tools/run-agent.tool';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { type AgentService } from 'src/engine/metadata-modules/ai/ai-agent/agent.service';

const AGENT_ID = '0b0f3b52-5a5f-4f0e-8a51-6a1f6a7f1c11';
const AGENT = {
  id: AGENT_ID,
  label: 'Lead researcher',
  universalIdentifier: 'agent-universal-identifier',
};
const WORKSPACE = { id: 'workspace-id' };

const MEMBER_AUTH_CONTEXT = {
  type: 'user',
  workspace: WORKSPACE,
  userWorkspaceId: 'user-workspace-id',
  workspaceMemberId: 'workspace-member-id',
} as unknown as WorkspaceAuthContext;

const API_KEY_AUTH_CONTEXT = {
  type: 'apiKey',
  workspace: WORKSPACE,
  apiKey: { id: 'api-key-id' },
} as unknown as WorkspaceAuthContext;

const AGENT_RUN_AUTH_CONTEXT = {
  type: 'user',
  workspace: WORKSPACE,
  userWorkspaceId: 'user-workspace-id',
  workspaceMemberId: 'workspace-member-id',
  agentId: 'calling-agent-id',
} as unknown as WorkspaceAuthContext;

const buildTool = () => {
  const run = jest.fn().mockResolvedValue({
    threadId: 'thread-id',
    runId: 'run-id',
    status: 'COMPLETED',
    result: { response: 'Three leads' },
    error: null,
    success: true,
  });
  const tool = new RunAgentTool(
    {
      findOneAgentById: jest.fn(async ({ id }: { id: string }) => {
        if (id !== AGENT_ID) {
          throw new AiException(
            'Agent not found',
            AiExceptionCode.AGENT_NOT_FOUND,
          );
        }

        return AGENT;
      }),
    } as unknown as AgentService,
    { run } as unknown as AgentRunService,
  );

  return { tool, run };
};

const buildContext = (
  authContext: WorkspaceAuthContext | undefined,
): ToolContext => ({ workspaceId: WORKSPACE.id, authContext });

describe('RunAgentTool', () => {
  it('runs the agent as the member who called and returns its reply', async () => {
    const { tool, run } = buildTool();

    const output = await tool.execute({
      input: { agentId: AGENT_ID, prompt: 'Find three leads' },
      context: buildContext(MEMBER_AUTH_CONTEXT),
    });

    expect(run).toHaveBeenCalledWith({
      workspace: WORKSPACE,
      requestUserWorkspaceId: 'user-workspace-id',
      requestWorkspaceMemberId: 'workspace-member-id',
      callerApplication: undefined,
      authContext: MEMBER_AUTH_CONTEXT,
      input: {
        agentUniversalIdentifier: 'agent-universal-identifier',
        input: [{ role: 'user', content: 'Find three leads' }],
      },
    });
    expect(output).toMatchObject({
      success: true,
      result: {
        status: 'COMPLETED',
        threadId: 'thread-id',
        result: { response: 'Three leads' },
      },
    });
  });

  it('runs the agent for a caller that is not a member', async () => {
    const { tool, run } = buildTool();

    await tool.execute({
      input: { agentId: AGENT_ID, prompt: 'Find three leads' },
      context: buildContext(API_KEY_AUTH_CONTEXT),
    });

    expect(run).toHaveBeenCalledWith(
      expect.objectContaining({
        requestUserWorkspaceId: null,
        requestWorkspaceMemberId: null,
        authContext: API_KEY_AUTH_CONTEXT,
      }),
    );
  });

  it('reports a run that outlasts the call as still working', async () => {
    const { tool, run } = buildTool();

    run.mockResolvedValue({
      threadId: 'thread-id',
      runId: 'run-id',
      status: 'RUNNING',
      result: null,
      error: null,
      success: true,
    });

    const output = await tool.execute({
      input: { agentId: AGENT_ID, prompt: 'Find three leads' },
      context: buildContext(MEMBER_AUTH_CONTEXT),
    });

    expect(output).toMatchObject({
      success: true,
      message:
        'Agent Lead researcher is still working in conversation thread-id',
      result: { status: 'RUNNING', threadId: 'thread-id' },
    });
  });

  it('reports a failed run as a failure', async () => {
    const { tool, run } = buildTool();

    run.mockResolvedValue({
      threadId: 'thread-id',
      runId: 'run-id',
      status: 'FAILED',
      result: null,
      error: 'The model is unavailable',
      success: false,
    });

    expect(
      await tool.execute({
        input: { agentId: AGENT_ID, prompt: 'Find three leads' },
        context: buildContext(MEMBER_AUTH_CONTEXT),
      }),
    ).toMatchObject({ success: false, error: 'The model is unavailable' });
  });

  it('reports why a run was refused', async () => {
    const { tool, run } = buildTool();

    run.mockRejectedValue(new Error('The caller cannot use this agent'));

    expect(
      await tool.execute({
        input: { agentId: AGENT_ID, prompt: 'Find three leads' },
        context: buildContext(MEMBER_AUTH_CONTEXT),
      }),
    ).toMatchObject({
      success: false,
      error: 'The caller cannot use this agent',
    });
  });

  it('refuses an agent the caller cannot see, and a caller without an identity', async () => {
    const { tool, run } = buildTool();

    expect(
      await tool.execute({
        input: {
          agentId: '9d1e1c2b-7c3a-4b55-9f0e-2f3b7c8d9e10',
          prompt: 'Find three leads',
        },
        context: buildContext(MEMBER_AUTH_CONTEXT),
      }),
    ).toMatchObject({ success: false });
    expect(
      await tool.execute({
        input: { agentId: AGENT_ID, prompt: 'Find three leads' },
        context: buildContext(undefined),
      }),
    ).toMatchObject({ success: false });
    expect(run).not.toHaveBeenCalled();
  });

  it('refuses a call made from inside an agent run', async () => {
    const { tool, run } = buildTool();

    expect(
      await tool.execute({
        input: { agentId: AGENT_ID, prompt: 'Find three leads' },
        context: buildContext(AGENT_RUN_AUTH_CONTEXT),
      }),
    ).toMatchObject({
      success: false,
      error: 'An agent run cannot call run_agent',
    });
    expect(run).not.toHaveBeenCalled();
  });
});
