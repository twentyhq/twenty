import { ToolCategory } from 'twenty-shared/ai';
import { FeatureFlagKey } from 'twenty-shared/types';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { AgentService } from 'src/engine/metadata-modules/ai/ai-agent/agent.service';
import { AGENT_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/ai/ai-agent/constants/agent-read-access-policy.constant';
import { toAgentSummary } from 'src/engine/metadata-modules/ai/ai-agent/tools/utils/to-agent-summary.util';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { isApplicationReachable } from 'src/engine/permissions/application-access/utils/is-application-reachable.util';
import { resolveToolCallerReachableApplications } from 'src/engine/core-modules/tool-provider/utils/resolve-tool-caller-reachable-applications.util';

const listAgentsInputSchema = z.strictObject({});

@DefineTool({
  name: 'list_agents',
  isReadOnly: true,
  category: ToolCategory.AGENT,
  accessPolicy: {
    ...AGENT_READ_ACCESS_POLICY,
    requiredFeatureFlags: [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED],
  },
  description: `List the AI agents of the workspace with their prompt, model, role and triggers. System agents, such as those backing workflow AI steps, and archived agents are not included. Agents installed by an application are listed, but only that application can change them.`,
})
export class ListAgentsTool extends BaseTool<typeof listAgentsInputSchema> {
  readonly inputSchema = listAgentsInputSchema;

  constructor(
    private readonly agentService: AgentService,
    private readonly applicationAccessService: ApplicationAccessService,
  ) {
    super();
  }

  async execute({
    context,
  }: ToolExecuteArgs<typeof listAgentsInputSchema>): Promise<ToolOutput> {
    const { workspaceId } = context;
    const [agents, reachableApplications] = await Promise.all([
      this.agentService.findManyAgents({ workspaceId }),
      resolveToolCallerReachableApplications({
        applicationAccessService: this.applicationAccessService,
        context,
        operation: 'read',
      }),
    ]);

    const listedAgents = (
      await this.agentService.toAgentDtos({
        flatAgentsWithRoleId: agents.filter(
          (agent) =>
            agent.isActive &&
            !agent.isSystem &&
            isApplicationReachable({
              reachableApplications,
              applicationId: agent.applicationId,
            }),
        ),
        workspaceId,
      })
    ).map(toAgentSummary);

    return {
      success: true,
      message: `Found ${listedAgents.length} agent(s)`,
      result: { agents: listedAgents, count: listedAgents.length },
    };
  }
}
