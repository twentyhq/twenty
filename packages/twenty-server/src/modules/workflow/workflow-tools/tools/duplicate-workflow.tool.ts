import { ItemPermissionFlag } from 'twenty-shared/constants';
import { z } from 'zod';
import { ToolCategory } from 'twenty-shared/ai';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { CoreWorkflowMutationWorkspaceService } from 'src/engine/core-modules/workflow/services/core-workflow-mutation.workspace-service';
import { WORKFLOW_TOOL_AUTH_PRINCIPALS } from 'src/modules/workflow/workflow-tools/constants/workflow-tool-auth-principals.constant';
import { WorkflowBaseTool } from 'src/modules/workflow/workflow-tools/tools/workflow-base.tool';
import { buildWorkflowToolFailureOutput } from 'src/modules/workflow/workflow-tools/utils/build-workflow-tool-failure-output.util';

const duplicateWorkflowSchema = z.strictObject({
  coreWorkflowId: z
    .uuid()
    .describe(
      'The core workflow UUID to duplicate, as returned by list_workflows',
    ),
  coreWorkflowVersionId: z
    .uuid()
    .describe('The version of that workflow to copy, as get_workflow lists it'),
});

@DefineTool({
  name: 'duplicate_workflow',
  category: ToolCategory.WORKFLOW,
  accessPolicy: {
    authPrincipals: WORKFLOW_TOOL_AUTH_PRINCIPALS,
    requiredPermissionFlags: [ItemPermissionFlag.WORKFLOW_CREATE_PRIVATE],
  },
  icon: 'IconSettingsAutomation',
  description:
    'Duplicate a workflow: creates a new workflow named "<name> (Duplicate)" whose draft version copies the trigger and steps of the given version. The copy is not activated and keeps the privacy of the original.',
})
export class DuplicateWorkflowTool extends WorkflowBaseTool<
  typeof duplicateWorkflowSchema
> {
  readonly inputSchema = duplicateWorkflowSchema;

  constructor(
    private readonly coreWorkflowMutationService: CoreWorkflowMutationWorkspaceService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<typeof duplicateWorkflowSchema>): Promise<ToolOutput> {
    const context = this.toWorkflowToolContextOrThrow(toolContext);

    try {
      const duplicatedCoreWorkflow =
        await this.coreWorkflowMutationService.duplicateWorkflow({
          workspaceId: context.workspaceId,
          authContext: context.authContext,
          coreWorkflowIdToDuplicate: parameters.coreWorkflowId,
          coreWorkflowVersionIdToCopy: parameters.coreWorkflowVersionId,
        });

      return {
        success: true,
        message: `Duplicated workflow ${parameters.coreWorkflowId} as ${duplicatedCoreWorkflow.name}`,
        result: {
          coreWorkflowId: duplicatedCoreWorkflow.id,
          name: duplicatedCoreWorkflow.name,
        },
      };
    } catch (error) {
      return buildWorkflowToolFailureOutput({
        error,
        messagePrefix: 'Failed to duplicate workflow',
      });
    }
  }
}
