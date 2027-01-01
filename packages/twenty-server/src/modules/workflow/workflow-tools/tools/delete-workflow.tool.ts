import { ItemPermissionFlag } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';
import { ToolCategory } from 'twenty-shared/ai';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WORKFLOW_TOOL_AUTH_PRINCIPALS } from 'src/modules/workflow/workflow-tools/constants/workflow-tool-auth-principals.constant';
import { WorkflowBaseTool } from 'src/modules/workflow/workflow-tools/tools/workflow-base.tool';
import { CoreWorkflowListService } from 'src/engine/core-modules/workflow/services/core-workflow-list.service';
import { CoreWorkflowMutationWorkspaceService } from 'src/engine/core-modules/workflow/services/core-workflow-mutation.workspace-service';

const deleteWorkflowSchema = z.strictObject({
  coreWorkflowId: z
    .string()
    .uuid()
    .describe('The core workflow UUID to delete'),
});

@DefineTool({
  name: 'delete_workflow',
  category: ToolCategory.WORKFLOW,
  accessPolicy: {
    authPrincipals: WORKFLOW_TOOL_AUTH_PRINCIPALS,
    requiredPermissionFlags: [ItemPermissionFlag.WORKFLOW_DELETE],
  },
  icon: 'IconSettingsAutomation',
  isDestructive: true,
  description:
    'Delete a workflow by its core workflow ID. This also removes its versions, runs and automated triggers, and deactivates any active version. Use list_workflows to find the coreWorkflowId.',
})
export class DeleteWorkflowTool extends WorkflowBaseTool<
  typeof deleteWorkflowSchema
> {
  readonly inputSchema = deleteWorkflowSchema;

  constructor(
    private readonly coreWorkflowListService: CoreWorkflowListService,
    private readonly coreWorkflowMutationService: CoreWorkflowMutationWorkspaceService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<typeof deleteWorkflowSchema>): Promise<ToolOutput> {
    const context = this.toWorkflowToolContextOrThrow(toolContext);

    try {
      const { coreWorkflowId } = parameters;
      const { workspaceId } = context;

      const coreWorkflow = await this.coreWorkflowListService.findOneById({
        workspaceId,
        callerApplication: undefined,
        coreWorkflowId,
      });

      if (!isDefined(coreWorkflow)) {
        return {
          success: false,
          error: 'Workflow not found',
          message: `No workflow found with core ID ${coreWorkflowId}`,
        };
      }

      await this.coreWorkflowMutationService.deleteWorkflows({
        workspaceId,
        coreWorkflowIds: [coreWorkflowId],
      });

      return {
        success: true,
        message: `Successfully deleted workflow ${coreWorkflowId}`,
        result: { coreWorkflowId },
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      return {
        success: false,
        error: errorMessage,
        message: `Failed to delete workflow: ${errorMessage}`,
      };
    }
  }
}
