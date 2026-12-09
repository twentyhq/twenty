import { z } from 'zod';

import { workflowStepConnectionOptionsSchema } from 'src/modules/workflow/workflow-tools/tools/schemas/workflow-step-connection-options.schema';
import { ToolCategory } from 'twenty-shared/ai';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WORKFLOW_TOOL_ACCESS_POLICY } from 'src/modules/workflow/workflow-tools/constants/workflow-tool-access-policy.constant';
import { WorkflowBaseTool } from 'src/modules/workflow/workflow-tools/tools/workflow-base.tool';
import { CoreWorkflowVersionMutationWorkspaceService } from 'src/engine/core-modules/workflow/services/core-workflow-version-mutation.workspace-service';

const createWorkflowVersionEdgeSchema = z.object({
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

type CreateWorkflowVersionEdgeInput = z.infer<
  typeof createWorkflowVersionEdgeSchema
>;

@DefineTool({
  name: 'create_workflow_version_edge',
  category: ToolCategory.WORKFLOW,
  accessPolicy: WORKFLOW_TOOL_ACCESS_POLICY,
  icon: 'IconSettingsAutomation',
  description:
    'Create a connection (edge) between two workflow steps. This defines the flow between steps.',
})
export class CreateWorkflowVersionEdgeTool extends WorkflowBaseTool<
  typeof createWorkflowVersionEdgeSchema
> {
  readonly inputSchema = createWorkflowVersionEdgeSchema;

  constructor(
    private readonly coreWorkflowVersionMutationService: CoreWorkflowVersionMutationWorkspaceService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<
    typeof createWorkflowVersionEdgeSchema
  >): Promise<ToolOutput> {
    const context = this.toWorkflowToolContext(toolContext);

    try {
      const stepChanges =
        await this.coreWorkflowVersionMutationService.createEdge({
          source: parameters.source,
          target: parameters.target,
          coreWorkflowVersionId: parameters.coreWorkflowVersionId,
          workspaceId: context.workspaceId,
          sourceConnectionOptions: parameters.sourceConnectionOptions,
        });

      return {
        success: true,
        message: `Connected ${parameters.source} to ${parameters.target}`,
        result: stepChanges,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: `Failed to create workflow version edge: ${error.message}`,
      };
    }
  }
}
