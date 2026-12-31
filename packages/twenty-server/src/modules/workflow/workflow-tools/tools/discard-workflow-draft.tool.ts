import { ItemPermissionFlag } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';
import { ToolCategory } from 'twenty-shared/ai';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { CoreWorkflowMutationWorkspaceService } from 'src/engine/core-modules/workflow/services/core-workflow-mutation.workspace-service';
import { WORKFLOW_TOOL_AUTH_PRINCIPALS } from 'src/modules/workflow/workflow-tools/constants/workflow-tool-auth-principals.constant';
import { WorkflowBaseTool } from 'src/modules/workflow/workflow-tools/tools/workflow-base.tool';

const discardWorkflowDraftSchema = z.strictObject({
  coreWorkflowVersionId: z
    .uuid()
    .describe(
      'The DRAFT core workflow version UUID to discard, as get_workflow lists it',
    ),
});

@DefineTool({
  name: 'discard_workflow_draft',
  category: ToolCategory.WORKFLOW,
  accessPolicy: {
    authPrincipals: WORKFLOW_TOOL_AUTH_PRINCIPALS,
    requiredPermissionFlags: [ItemPermissionFlag.WORKFLOW_UPDATE],
    acceptsPermissionOnOneItem: true,
  },
  icon: 'IconSettingsAutomation',
  isDestructive: true,
  description:
    'Discard the draft version of a workflow, deleting its unpublished changes so the workflow goes back to its last published version. Only a DRAFT version can be discarded, and not when it is the only version of the workflow (delete the workflow instead).',
})
export class DiscardWorkflowDraftTool extends WorkflowBaseTool<
  typeof discardWorkflowDraftSchema
> {
  readonly inputSchema = discardWorkflowDraftSchema;

  constructor(
    private readonly coreWorkflowMutationService: CoreWorkflowMutationWorkspaceService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<typeof discardWorkflowDraftSchema>): Promise<ToolOutput> {
    const context = this.toWorkflowToolContextOrThrow(toolContext);

    try {
      const coreWorkflowId =
        await this.coreWorkflowMutationService.discardDraftVersion({
          workspaceId: context.workspaceId,
          coreWorkflowVersionId: parameters.coreWorkflowVersionId,
        });

      if (!isDefined(coreWorkflowId)) {
        return {
          success: false,
          error: 'Workflow version not found',
          message: `No workflow version found with core ID ${parameters.coreWorkflowVersionId}`,
        };
      }

      return {
        success: true,
        message: `Discarded draft version ${parameters.coreWorkflowVersionId} of workflow ${coreWorkflowId}`,
        result: {
          coreWorkflowId,
          coreWorkflowVersionId: parameters.coreWorkflowVersionId,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: `Failed to discard workflow draft: ${error.message}`,
      };
    }
  }
}
