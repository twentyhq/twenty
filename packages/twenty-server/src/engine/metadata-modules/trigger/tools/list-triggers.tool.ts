import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { TRIGGER_ACCESS_POLICY } from 'src/engine/metadata-modules/trigger/constants/trigger-access-policy.constant';
import { TriggerService } from 'src/engine/metadata-modules/trigger/services/trigger.service';
import { TriggerToolAccessService } from 'src/engine/metadata-modules/trigger/tools/services/trigger-tool-access.service';
import { TriggerToolDefinitionService } from 'src/engine/metadata-modules/trigger/tools/services/trigger-tool-definition.service';
import { getTriggerCallerFromToolContext } from 'src/engine/metadata-modules/trigger/tools/utils/get-trigger-caller-from-tool-context.util';

const listTriggersInputSchema = z.strictObject({
  logicFunctionId: z.uuid().optional(),
  agentId: z.uuid().optional(),
  workflowId: z.uuid().optional(),
});

@DefineTool({
  name: 'list_triggers',
  isReadOnly: true,
  category: ToolCategory.METADATA,
  accessPolicy: TRIGGER_ACCESS_POLICY,
  icon: 'IconSettings',
  description:
    'List what starts a logic function, an agent or a workflow on its own: schedules, record changes, application events and http routes. Pass exactly one id.',
})
export class ListTriggersTool extends BaseTool<typeof listTriggersInputSchema> {
  readonly inputSchema = listTriggersInputSchema;

  constructor(
    private readonly triggerService: TriggerService,
    private readonly triggerToolAccessService: TriggerToolAccessService,
    private readonly triggerToolDefinitionService: TriggerToolDefinitionService,
  ) {
    super();
  }

  async execute({
    input,
    context,
  }: ToolExecuteArgs<typeof listTriggersInputSchema>): Promise<ToolOutput> {
    await this.triggerToolAccessService.assertAgentToolsEnabledForTargetOrThrow(
      {
        agentId: input.agentId,
        workspaceId: context.workspaceId,
      },
    );

    const triggers = await this.triggerService.findTriggersOfTarget({
      targetIds: input,
      caller: getTriggerCallerFromToolContext(context),
    });

    return {
      success: true,
      message: `Found ${triggers.length} trigger(s)`,
      result: await this.triggerToolDefinitionService.toTriggerSummaries({
        triggers,
        workspaceId: context.workspaceId,
      }),
    };
  }
}
