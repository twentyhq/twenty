import { z } from 'zod';
import { ToolCategory } from 'twenty-shared/ai';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WORKFLOW_TOOL_ACCESS_POLICY } from 'src/modules/workflow/workflow-tools/constants/workflow-tool-access-policy.constant';
import { WorkflowBaseTool } from 'src/modules/workflow/workflow-tools/tools/workflow-base.tool';
import { CoreWorkflowVersionMutationWorkspaceService } from 'src/engine/core-modules/workflow/services/core-workflow-version-mutation.workspace-service';

const createDraftFromWorkflowVersionSchema = z.object({
  coreWorkflowId: z.string().uuid().describe('The core workflow UUID'),
  coreWorkflowVersionIdToCopy: z
    .string()
    .uuid()
    .describe('The core workflow version UUID to create a draft from'),
});

type CreateDraftFromWorkflowVersionInput = z.infer<
  typeof createDraftFromWorkflowVersionSchema
>;

@DefineTool({
  name: 'create_draft_from_workflow_version',
  category: ToolCategory.WORKFLOW,
  accessPolicy: WORKFLOW_TOOL_ACCESS_POLICY,
  icon: 'IconSettingsAutomation',
  isDestructive: true,
  description:
    'Create a new draft workflow version from an existing one. This allows for iterative workflow development. Returns the new core workflow version.',
})
export class CreateDraftFromWorkflowVersionTool extends WorkflowBaseTool<
  typeof createDraftFromWorkflowVersionSchema
> {
  readonly inputSchema = createDraftFromWorkflowVersionSchema;

  constructor(
    private readonly coreWorkflowVersionMutationService: CoreWorkflowVersionMutationWorkspaceService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<
    typeof createDraftFromWorkflowVersionSchema
  >): Promise<ToolOutput> {
    const context = this.toWorkflowToolContext(toolContext);

    try {
      const coreWorkflowVersion =
        await this.coreWorkflowVersionMutationService.createDraftFromCoreWorkflowVersion(
          {
            workspaceId: context.workspaceId,
            coreWorkflowId: parameters.coreWorkflowId,
            coreWorkflowVersionIdToCopy: parameters.coreWorkflowVersionIdToCopy,
          },
        );

      return {
        success: true,
        message: `Created draft version ${coreWorkflowVersion.id}`,
        result: {
          coreWorkflowVersionId: coreWorkflowVersion.id,
          coreWorkflowId: parameters.coreWorkflowId,
          status: coreWorkflowVersion.status,
          name: coreWorkflowVersion.label,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: `Failed to create draft from workflow version: ${error.message}`,
      };
    }
  }
}
