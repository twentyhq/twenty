import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { ToolCategory } from 'twenty-shared/ai';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { AGENT_RUN_ACCESS_POLICY } from 'src/engine/metadata-modules/ai/ai-agent-execution/constants/agent-run-access-policy.constant';
import { AgentRunService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run.service';
import { AgentService } from 'src/engine/metadata-modules/ai/ai-agent/agent.service';

const runAgentInputSchema = z.strictObject({
  agentId: z.uuid().describe('The agent to run, as returned by list_agents.'),
  prompt: z
    .string()
    .min(1)
    .describe(
      'What the agent should do, with everything it needs to know: it starts with no context from this conversation.',
    ),
});

@DefineTool({
  name: 'run_agent',
  category: ToolCategory.AGENT,
  accessPolicy: {
    ...AGENT_RUN_ACCESS_POLICY,
    requiredFeatureFlags: [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED],
  },
  isDestructive: true,
  isOpenWorld: true,
  description:
    'Run an AI agent of the workspace on a task and get its reply. The agent works in a conversation of its own, with the tools its role allows and never more access than you have. The run has real side effects: records can be created or updated and emails sent. A run still going when the call returns has status RUNNING or SUSPENDED and finishes on its own; its reply lands in the conversation the result names.',
})
export class RunAgentTool extends BaseTool<typeof runAgentInputSchema> {
  readonly inputSchema = runAgentInputSchema;

  constructor(
    private readonly agentService: AgentService,
    private readonly agentRunService: AgentRunService,
  ) {
    super();
  }

  async execute({
    input,
    context,
  }: ToolExecuteArgs<typeof runAgentInputSchema>): Promise<ToolOutput> {
    const { authContext, workspaceId } = context;

    if (!isDefined(authContext)) {
      return {
        success: false,
        message: 'Failed to run agent: the caller is not authenticated',
        error: 'Running an agent requires an authenticated caller',
      };
    }

    // a run already hands work over with its own wait tool, one level deep
    if ('agentId' in authContext && isDefined(authContext.agentId)) {
      return {
        success: false,
        message: 'Failed to run agent: an agent run cannot start another here',
        error: 'An agent run cannot call run_agent',
      };
    }

    const agent = await this.agentService
      .findOneAgentById({ id: input.agentId, workspaceId })
      .catch((error: unknown) => {
        if (
          error instanceof AiException &&
          error.code === AiExceptionCode.AGENT_NOT_FOUND
        ) {
          return undefined;
        }

        throw error;
      });

    if (!isDefined(agent)) {
      return {
        success: false,
        message: `Failed to run agent: agent ${input.agentId} not found`,
        error: `Agent ${input.agentId} not found. Call list_agents for the agents you can run.`,
      };
    }

    try {
      const run = await this.agentRunService.run({
        workspace: authContext.workspace,
        requestUserWorkspaceId: isUserAuthContext(authContext)
          ? authContext.userWorkspaceId
          : null,
        requestWorkspaceMemberId: isUserAuthContext(authContext)
          ? authContext.workspaceMemberId
          : null,
        callerApplication: context.application,
        authContext,
        input: {
          agentUniversalIdentifier: agent.universalIdentifier,
          input: [{ role: 'user', content: input.prompt }],
        },
      });

      if (run.status === 'FAILED') {
        return {
          success: false,
          message: `Agent ${agent.label} failed`,
          error: run.error ?? 'The agent run failed',
        };
      }

      return {
        success: true,
        message:
          run.status === 'COMPLETED'
            ? `Agent ${agent.label} finished`
            : `Agent ${agent.label} is still working in conversation ${run.threadId}`,
        result: {
          status: run.status,
          threadId: run.threadId,
          runId: run.runId,
          result: run.result,
        },
      };
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);

      return {
        success: false,
        message: `Failed to run agent: ${reason}`,
        error: reason,
      };
    }
  }
}
