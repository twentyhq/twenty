import { ToolCategory } from 'twenty-shared/ai';
import { ItemPermissionFlag } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { fromFlatAgentWithRoleIdToAgentDto } from 'src/engine/metadata-modules/flat-agent/utils/from-agent-entity-to-agent-dto.util';
import { AgentService } from 'src/engine/metadata-modules/ai/ai-agent/agent.service';
import { AGENT_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/ai/ai-agent/constants/agent-read-access-policy.constant';
import { AgentAccessService } from 'src/engine/metadata-modules/ai/ai-agent/services/agent-access.service';
import { toAgentSummary } from 'src/engine/metadata-modules/ai/ai-agent/tools/utils/to-agent-summary.util';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';

const listAgentsInputSchema = z.strictObject({});

@DefineTool({
  name: 'list_agents',
  isReadOnly: true,
  category: ToolCategory.AGENT,
  accessPolicy: {
    ...AGENT_READ_ACCESS_POLICY,
    requiredFeatureFlags: [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED],
  },
  description: `List the AI agents of the workspace with their prompt, model and role. Use list_triggers to see what starts one. System agents, such as those backing workflow AI steps, and archived agents are not included. Agents installed by an application are listed, but only that application can change them.`,
})
export class ListAgentsTool extends BaseTool<typeof listAgentsInputSchema> {
  readonly inputSchema = listAgentsInputSchema;

  constructor(
    private readonly agentAccessService: AgentAccessService,
    private readonly agentService: AgentService,
    private readonly applicationAccessService: ApplicationAccessService,
  ) {
    super();
  }

  async execute({
    context,
  }: ToolExecuteArgs<typeof listAgentsInputSchema>): Promise<ToolOutput> {
    const { workspaceId } = context;
    const agents = await this.applicationAccessService.filterReachable({
      items: await this.agentAccessService.filterPermittedAgents({
        agents: await this.agentService.findManyAgents({ workspaceId }),
        workspaceId,
        permissionFlag: ItemPermissionFlag.AGENT_READ,
        authContext: context.authContext,
      }),
      authContext: context.authContext,
      callingApplication: context.application,
      operation: 'read',
    });

    const listedAgents = agents
      .filter((agent) => agent.isActive && !agent.isSystem)
      .map((agent) => toAgentSummary(fromFlatAgentWithRoleIdToAgentDto(agent)));

    return {
      success: true,
      message: `Found ${listedAgents.length} agent(s)`,
      result: { agents: listedAgents, count: listedAgents.length },
    };
  }
}
