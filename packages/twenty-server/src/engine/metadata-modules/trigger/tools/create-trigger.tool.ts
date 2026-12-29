import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { TRIGGER_CREATE_DELETE_ACCESS_POLICY } from 'src/engine/metadata-modules/trigger/constants/trigger-create-delete-access-policy.constant';
import { TriggerService } from 'src/engine/metadata-modules/trigger/services/trigger.service';
import { agentTriggerRunSchema } from 'src/engine/metadata-modules/trigger/tools/schemas/agent-trigger-run.schema';
import { triggerDefinitionSchema } from 'src/engine/metadata-modules/trigger/tools/schemas/trigger-definition.schema';
import { TriggerToolAccessService } from 'src/engine/metadata-modules/trigger/tools/services/trigger-tool-access.service';
import { TriggerToolDefinitionService } from 'src/engine/metadata-modules/trigger/tools/services/trigger-tool-definition.service';
import { getTriggerCallerFromToolContext } from 'src/engine/metadata-modules/trigger/tools/utils/get-trigger-caller-from-tool-context.util';

const createTriggerInputSchema = z.strictObject({
  logicFunctionId: z
    .uuid()
    .optional()
    .describe('Logic function to start. Pass it or agentId, not both.'),
  agentId: z
    .uuid()
    .optional()
    .describe('Agent to start. Pass it or logicFunctionId, not both.'),
  definition: triggerDefinitionSchema,
  agentRun: agentTriggerRunSchema
    .optional()
    .describe('How the agent runs. Only with agentId.'),
  isActive: z
    .boolean()
    .optional()
    .describe('Whether the trigger starts runs. Defaults to true.'),
});

@DefineTool({
  name: 'create_trigger',
  category: ToolCategory.METADATA,
  accessPolicy: TRIGGER_CREATE_DELETE_ACCESS_POLICY,
  icon: 'IconSettings',
  description:
    'Add a trigger to a logic function or an agent, so it starts on its own. It keeps firing after this conversation: confirm it with the user first. The trigger of a workflow is part of the workflow, and the triggers of an installed application come with it.',
})
export class CreateTriggerTool extends BaseTool<
  typeof createTriggerInputSchema
> {
  readonly inputSchema = createTriggerInputSchema;

  constructor(
    private readonly triggerService: TriggerService,
    private readonly triggerToolAccessService: TriggerToolAccessService,
    private readonly triggerToolDefinitionService: TriggerToolDefinitionService,
  ) {
    super();
  }

  async execute({
    input: { logicFunctionId, agentId, definition, agentRun, isActive },
    context,
  }: ToolExecuteArgs<typeof createTriggerInputSchema>): Promise<ToolOutput> {
    const { workspaceId } = context;

    await this.triggerToolAccessService.assertAgentToolsEnabledForTargetOrThrow(
      {
        agentId,
        workspaceId,
      },
    );

    const trigger = await this.triggerService.createTrigger({
      input: {
        logicFunctionId,
        agentId,
        isActive,
        targetSettings: agentRun,
        ...(await this.triggerToolDefinitionService.toTriggerSettingsOrThrow({
          definition,
          workspaceId,
        })),
      },
      caller: getTriggerCallerFromToolContext(context),
    });

    return {
      success: true,
      message: 'Trigger created',
      result: await this.triggerToolDefinitionService.toTriggerSummary({
        trigger,
        workspaceId,
      }),
    };
  }
}
