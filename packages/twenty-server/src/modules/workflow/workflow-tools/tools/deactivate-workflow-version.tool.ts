import { z } from 'zod';
import { ToolCategory } from 'twenty-shared/ai';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WORKFLOW_TOOL_ACCESS_POLICY } from 'src/modules/workflow/workflow-tools/constants/workflow-tool-access-policy.constant';
import { WorkflowBaseTool } from 'src/modules/workflow/workflow-tools/tools/workflow-base.tool';
import { CoreWorkflowLifecycleWorkspaceService } from 'src/engine/core-modules/workflow/services/core-workflow-lifecycle.workspace-service';

const deactivateWorkflowVersionSchema = z.object({
  coreWorkflowVersionId: z
    .string()
    .uuid()
    .describe('The core workflow version UUID to deactivate'),
});

type DeactivateWorkflowVersionInput = z.infer<
  typeof deactivateWorkflowVersionSchema
>;

@DefineTool({
  name: 'deactivate_workflow_version',
  category: ToolCategory.WORKFLOW,
  accessPolicy: WORKFLOW_TOOL_ACCESS_POLICY,
  icon: 'IconSettingsAutomation',
  isDestructive: true,
  description:
    'Deactivate a workflow version. This makes the workflow version inactive and unavailable for execution.',
})
export class DeactivateWorkflowVersionTool extends WorkflowBaseTool<
  typeof deactivateWorkflowVersionSchema
> {
  readonly inputSchema = deactivateWorkflowVersionSchema;

  constructor(
    private readonly coreWorkflowLifecycleService: CoreWorkflowLifecycleWorkspaceService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<
    typeof deactivateWorkflowVersionSchema
  >): Promise<ToolOutput> {
    const context = this.toWorkflowToolContext(toolContext);

    try {
      await this.coreWorkflowLifecycleService.deactivateCoreWorkflowVersion({
        workspaceId: context.workspaceId,
        coreWorkflowVersionId: parameters.coreWorkflowVersionId,
      });

      return {
        success: true,
        message: `Deactivated workflow version ${parameters.coreWorkflowVersionId}`,
        result: { coreWorkflowVersionId: parameters.coreWorkflowVersionId },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: `Failed to deactivate workflow version: ${error.message}`,
      };
    }
  }
}
