import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { TRIGGER_CREATE_DELETE_ACCESS_POLICY } from 'src/engine/metadata-modules/trigger/constants/trigger-create-delete-access-policy.constant';
import { TriggerService } from 'src/engine/metadata-modules/trigger/services/trigger.service';
import { TriggerToolAccessService } from 'src/engine/metadata-modules/trigger/tools/services/trigger-tool-access.service';
import { getTriggerCallerFromToolContext } from 'src/engine/metadata-modules/trigger/tools/utils/get-trigger-caller-from-tool-context.util';

const deleteTriggerInputSchema = z.strictObject({
  id: z.uuid().describe('Id of the trigger, as returned by list_triggers'),
});

@DefineTool({
  name: 'delete_trigger',
  isDestructive: true,
  category: ToolCategory.METADATA,
  accessPolicy: TRIGGER_CREATE_DELETE_ACCESS_POLICY,
  icon: 'IconSettings',
  description:
    'Delete a trigger of a logic function or an agent. To stop it for a while, pause it with update_trigger instead.',
})
export class DeleteTriggerTool extends BaseTool<
  typeof deleteTriggerInputSchema
> {
  readonly inputSchema = deleteTriggerInputSchema;

  constructor(
    private readonly triggerService: TriggerService,
    private readonly triggerToolAccessService: TriggerToolAccessService,
  ) {
    super();
  }

  async execute({
    input: { id },
    context,
  }: ToolExecuteArgs<typeof deleteTriggerInputSchema>): Promise<ToolOutput> {
    const caller = getTriggerCallerFromToolContext(context);
    const { flatTrigger } =
      await this.triggerService.findEditableTriggerOrThrow({ id, caller });

    await this.triggerToolAccessService.assertAgentToolsEnabledForTargetOrThrow(
      {
        agentId: flatTrigger.agentId,
        workspaceId: context.workspaceId,
      },
    );
    await this.triggerService.deleteTrigger({ id, caller });

    return { success: true, message: 'Trigger deleted', result: { id } };
  }
}
