import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { TRIGGER_ACCESS_POLICY } from 'src/engine/metadata-modules/trigger/constants/trigger-access-policy.constant';
import { TriggerService } from 'src/engine/metadata-modules/trigger/services/trigger.service';
import { agentTriggerRunSchema } from 'src/engine/metadata-modules/trigger/tools/schemas/agent-trigger-run.schema';
import { triggerDefinitionSchema } from 'src/engine/metadata-modules/trigger/tools/schemas/trigger-definition.schema';
import { TriggerToolAccessService } from 'src/engine/metadata-modules/trigger/tools/services/trigger-tool-access.service';
import { TriggerToolDefinitionService } from 'src/engine/metadata-modules/trigger/tools/services/trigger-tool-definition.service';
import { getTriggerCallerFromToolContext } from 'src/engine/metadata-modules/trigger/tools/utils/get-trigger-caller-from-tool-context.util';
import { throwInvalidTriggerInput } from 'src/engine/metadata-modules/trigger/utils/throw-invalid-trigger-input.util';

const updateTriggerInputSchema = z.strictObject({
  id: z.uuid().describe('Id of the trigger, as returned by list_triggers'),
  definition: triggerDefinitionSchema
    .optional()
    .describe(
      'Replaces when the trigger fires, so pass every setting to keep. Its type cannot change: delete the trigger and create another one instead.',
    ),
  agentRun: agentTriggerRunSchema
    .optional()
    .describe(
      'How the agent runs. Only the fields you pass are changed. Only for the trigger of an agent.',
    ),
  isActive: z
    .boolean()
    .optional()
    .describe('Set to false to pause the trigger without deleting it.'),
});

@DefineTool({
  name: 'update_trigger',
  isDestructive: true,
  category: ToolCategory.METADATA,
  accessPolicy: TRIGGER_ACCESS_POLICY,
  icon: 'IconSettings',
  description:
    'Change, pause or resume a trigger of a logic function or an agent. A trigger shipped by an installed application can only be paused or resumed. Confirm changes with the user first.',
})
export class UpdateTriggerTool extends BaseTool<
  typeof updateTriggerInputSchema
> {
  readonly inputSchema = updateTriggerInputSchema;

  constructor(
    private readonly triggerService: TriggerService,
    private readonly triggerToolAccessService: TriggerToolAccessService,
    private readonly triggerToolDefinitionService: TriggerToolDefinitionService,
  ) {
    super();
  }

  async execute({
    input: { id, definition, agentRun, isActive },
    context,
  }: ToolExecuteArgs<typeof updateTriggerInputSchema>): Promise<ToolOutput> {
    const { workspaceId } = context;
    const caller = getTriggerCallerFromToolContext(context);
    const { flatTrigger } =
      await this.triggerService.findEditableTriggerOrThrow({ id, caller });

    await this.triggerToolAccessService.assertAgentToolsEnabledForTargetOrThrow(
      {
        agentId: flatTrigger.agentId,
        workspaceId,
      },
    );

    if (isDefined(definition) && definition.type !== flatTrigger.type) {
      return throwInvalidTriggerInput(
        `The type of a trigger cannot change: this one is ${flatTrigger.type}`,
      );
    }

    const trigger = await this.triggerService.updateTrigger({
      input: {
        id,
        update: {
          isActive,
          settings: isDefined(definition)
            ? (
                await this.triggerToolDefinitionService.toTriggerSettingsOrThrow(
                  { definition, workspaceId },
                )
              ).settings
            : undefined,
          targetSettings: isDefined(agentRun)
            ? { ...flatTrigger.targetSettings, ...agentRun }
            : undefined,
        },
      },
      caller,
    });

    return {
      success: true,
      message: 'Trigger updated',
      result: await this.triggerToolDefinitionService.toTriggerSummary({
        trigger,
        workspaceId,
      }),
    };
  }
}
