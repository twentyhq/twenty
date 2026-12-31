import {
  agentHumanReviewSchema,
  AUTO_SELECT_WORKSPACE_DEFAULT_MODEL_ID,
  ToolCategory,
} from 'twenty-shared/ai';
import { FeatureFlagKey } from 'twenty-shared/types';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { fromFlatAgentWithRoleIdToAgentDto } from 'src/engine/metadata-modules/flat-agent/utils/from-agent-entity-to-agent-dto.util';
import { AgentService } from 'src/engine/metadata-modules/ai/ai-agent/agent.service';
import { AGENT_CREATE_ACCESS_POLICY } from 'src/engine/metadata-modules/ai/ai-agent/constants/agent-create-access-policy.constant';
import { toAgentSummary } from 'src/engine/metadata-modules/ai/ai-agent/tools/utils/to-agent-summary.util';
import { AiModelRegistryService } from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-registry.service';
import { WorkspaceAiDataPolicyService } from 'src/engine/metadata-modules/ai/ai-models/services/workspace-ai-data-policy.service';

const createAgentInputSchema = z.strictObject({
  label: z.string().min(1).describe('Display name of the agent'),
  prompt: z
    .string()
    .min(1)
    .describe(
      'System prompt describing who the agent is and what it does on every run',
    ),
  description: z.string().optional().describe('Optional short description'),
  icon: z
    .string()
    .optional()
    .describe('Optional icon identifier (e.g. "IconRobot")'),
  modelId: z
    .string()
    .optional()
    .describe(
      `Model the agent runs on. Defaults to "${AUTO_SELECT_WORKSPACE_DEFAULT_MODEL_ID}", the workspace default model.`,
    ),
  roleId: z
    .uuid()
    .optional()
    .describe(
      'Role the agent acts with. Without a role the agent can neither read nor write any record.',
    ),
  humanReview: agentHumanReviewSchema
    .nullable()
    .optional()
    .describe(
      'Who the agent asks in the inbox when a trigger started it and it needs an answer or an approval, with optional instructions on when to ask. Defaults to the user creating the agent; null means it never asks.',
    ),
});

@DefineTool({
  name: 'create_agent',
  category: ToolCategory.AGENT,
  accessPolicy: {
    ...AGENT_CREATE_ACCESS_POLICY,
    requiredFeatureFlags: [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED],
  },
  description: `Create an AI agent that works on its own. Give it triggers with create_trigger (record events, a schedule or application events); it then acts with the tools its role allows, for example posting a note, updating records or sending a summary.

Before creating it, present the plan to the user (prompt, role, triggers) and get their confirmation, since the agent keeps running after this conversation.
Give the agent a role with the least access it needs (use list_roles to find one); without a role it cannot read or write records.
Write the prompt as standing instructions for every run, and put what to do for a specific trigger in that trigger's instructions with create_trigger.`,
})
export class CreateAgentTool extends BaseTool<typeof createAgentInputSchema> {
  readonly inputSchema = createAgentInputSchema;

  constructor(
    private readonly agentService: AgentService,
    private readonly aiModelRegistryService: AiModelRegistryService,
    private readonly workspaceAiDataPolicyService: WorkspaceAiDataPolicyService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: { workspaceId, authContext },
  }: ToolExecuteArgs<typeof createAgentInputSchema>): Promise<ToolOutput> {
    const modelId =
      parameters.modelId ?? AUTO_SELECT_WORKSPACE_DEFAULT_MODEL_ID;

    const aiDataPolicy =
      await this.workspaceAiDataPolicyService.getAiDataPolicyOrThrow(
        workspaceId,
      );

    this.aiModelRegistryService.validateModelAvailabilityOrThrow({
      modelId,
      aiDataPolicy,
    });

    const agent = await this.agentService.createOneAgent({
      input: {
        ...parameters,
        modelId,
      },
      workspaceId,
      authContext,
    });

    return {
      success: true,
      message: `Agent "${agent.label}" created`,
      result: toAgentSummary(fromFlatAgentWithRoleIdToAgentDto(agent)),
    };
  }
}
