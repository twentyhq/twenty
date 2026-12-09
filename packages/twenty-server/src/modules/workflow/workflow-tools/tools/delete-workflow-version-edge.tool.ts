import { z } from 'zod';

import { workflowStepConnectionOptionsSchema } from 'src/modules/workflow/workflow-tools/tools/schemas/workflow-step-connection-options.schema';
import { ToolCategory } from 'twenty-shared/ai';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WORKFLOW_TOOL_ACCESS_POLICY } from 'src/modules/workflow/workflow-tools/constants/workflow-tool-access-policy.constant';
import { WorkflowBaseTool } from 'src/modules/workflow/workflow-tools/tools/workflow-base.tool';
import { CoreWorkflowVersionMutationWorkspaceService } from 'src/engine/core-modules/workflow/services/core-workflow-version-mutation.workspace-service';

const deleteWorkflowVersionEdgeSchema = z.object({
  coreWorkflowVersionId: z
    .string()
    .uuid()
    .describe('The core workflow version UUID'),
  source: z
    .union([z.literal('trigger'), z.string().uuid()])
    .describe('The source step: "trigger" or a step UUID'),
  target: z.string().uuid().describe('The UUID of the target step'),
  sourceConnectionOptions: workflowStepConnectionOptionsSchema.optional(),
});

type DeleteWorkflowVersionEdgeInput = z.infer<
  typeof deleteWorkflowVersionEdgeSchema
>;

@DefineTool({
  name: 'delete_workflow_version_edge',
  category: ToolCategory.WORKFLOW,
  accessPolicy: WORKFLOW_TOOL_ACCESS_POLICY,
  icon: 'IconSettingsAutomation',
  isDestructive: true,
  description: 'Delete a connection (edge) between workflow steps.',
})
export class DeleteWorkflowVersionEdgeTool extends WorkflowBaseTool<
  typeof deleteWorkflowVersionEdgeSchema
> {
  readonly inputSchema = deleteWorkflowVersionEdgeSchema;

  constructor(
    private readonly coreWorkflowVersionMutationService: CoreWorkflowVersionMutationWorkspaceService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<
    typeof deleteWorkflowVersionEdgeSchema
  >): Promise<ToolOutput> {
    const context = this.toWorkflowToolContext(toolContext);

    try {
      const stepChanges =
        await this.coreWorkflowVersionMutationService.deleteEdge({
          source: parameters.source,
          target: parameters.target,
          coreWorkflowVersionId: parameters.coreWorkflowVersionId,
          workspaceId: context.workspaceId,
          sourceConnectionOptions: parameters.sourceConnectionOptions,
        });

      return {
        success: true,
        message: `Disconnected ${parameters.source} from ${parameters.target}`,
        result: stepChanges,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: `Failed to delete workflow version edge: ${error.message}`,
      };
    }
  }
}
