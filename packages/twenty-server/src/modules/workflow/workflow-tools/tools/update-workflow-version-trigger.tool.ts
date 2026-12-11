import { workflowTriggerSchema } from 'twenty-shared/workflow';
import { z } from 'zod';

import { type WorkflowTrigger } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';
import { ToolCategory } from 'twenty-shared/ai';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WORKFLOW_TOOL_ACCESS_POLICY } from 'src/modules/workflow/workflow-tools/constants/workflow-tool-access-policy.constant';
import { WorkflowBaseTool } from 'src/modules/workflow/workflow-tools/tools/workflow-base.tool';
import { CoreWorkflowVersionMutationWorkspaceService } from 'src/engine/core-modules/workflow/services/core-workflow-version-mutation.workspace-service';

const updateWorkflowVersionTriggerSchema = z.strictObject({
  coreWorkflowVersionId: z
    .string()
    .uuid()
    .describe('The core workflow version UUID containing the trigger'),
  trigger: workflowTriggerSchema.describe('The updated trigger configuration'),
});

@DefineTool({
  name: 'update_workflow_version_trigger',
  category: ToolCategory.WORKFLOW,
  accessPolicy: WORKFLOW_TOOL_ACCESS_POLICY,
  icon: 'IconSettingsAutomation',
  isDestructive: true,
  description:
    'Update the trigger of a workflow version. This modifies the trigger configuration (e.g., changing trigger type, settings, or conditions).',
})
export class UpdateWorkflowVersionTriggerTool extends WorkflowBaseTool<
  typeof updateWorkflowVersionTriggerSchema
> {
  readonly inputSchema = updateWorkflowVersionTriggerSchema;

  constructor(
    private readonly coreWorkflowVersionMutationService: CoreWorkflowVersionMutationWorkspaceService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<
    typeof updateWorkflowVersionTriggerSchema
  >): Promise<ToolOutput> {
    const context = this.toWorkflowToolContextOrThrow(toolContext);

    try {
      const { trigger } =
        await this.coreWorkflowVersionMutationService.updateTrigger({
          workspaceId: context.workspaceId,
          coreWorkflowVersionId: parameters.coreWorkflowVersionId,
          trigger: parameters.trigger as WorkflowTrigger,
        });

      return {
        success: true,
        message: 'Updated the trigger',
        result: trigger ?? undefined,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: `Failed to update workflow version trigger: ${error.message}`,
      };
    }
  }
}
