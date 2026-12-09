import { z } from 'zod';
import { ToolCategory } from 'twenty-shared/ai';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WORKFLOW_TOOL_ACCESS_POLICY } from 'src/modules/workflow/workflow-tools/constants/workflow-tool-access-policy.constant';
import { WorkflowBaseTool } from 'src/modules/workflow/workflow-tools/tools/workflow-base.tool';
import { CoreWorkflowVersionMutationWorkspaceService } from 'src/engine/core-modules/workflow/services/core-workflow-version-mutation.workspace-service';

const deleteWorkflowVersionStepSchema = z.object({
  coreWorkflowVersionId: z
    .string()
    .uuid()
    .describe('The core workflow version UUID containing the step'),
  stepId: z.string().uuid().describe('The UUID of the step to delete'),
});

type DeleteWorkflowVersionStepInput = z.infer<
  typeof deleteWorkflowVersionStepSchema
>;

@DefineTool({
  name: 'delete_workflow_version_step',
  category: ToolCategory.WORKFLOW,
  accessPolicy: WORKFLOW_TOOL_ACCESS_POLICY,
  icon: 'IconSettingsAutomation',
  isDestructive: true,
  description:
    'Delete a step from a workflow version. This removes the step and updates the workflow structure.',
})
export class DeleteWorkflowVersionStepTool extends WorkflowBaseTool<
  typeof deleteWorkflowVersionStepSchema
> {
  readonly inputSchema = deleteWorkflowVersionStepSchema;

  constructor(
    private readonly coreWorkflowVersionMutationService: CoreWorkflowVersionMutationWorkspaceService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<
    typeof deleteWorkflowVersionStepSchema
  >): Promise<ToolOutput> {
    const context = this.toWorkflowToolContext(toolContext);

    try {
      const stepChanges =
        await this.coreWorkflowVersionMutationService.deleteStep({
          workspaceId: context.workspaceId,
          coreWorkflowVersionId: parameters.coreWorkflowVersionId,
          stepIdToDelete: parameters.stepId,
        });

      return {
        success: true,
        message: `Deleted step ${parameters.stepId}`,
        result: stepChanges,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: `Failed to delete workflow version step: ${error.message}`,
      };
    }
  }
}
