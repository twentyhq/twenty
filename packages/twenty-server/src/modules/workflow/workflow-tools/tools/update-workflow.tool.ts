import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';
import { ToolCategory } from 'twenty-shared/ai';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { CoreWorkflowListService } from 'src/engine/core-modules/workflow/services/core-workflow-list.service';
import { CoreWorkflowMutationWorkspaceService } from 'src/engine/core-modules/workflow/services/core-workflow-mutation.workspace-service';
import { WORKFLOW_TOOL_ACCESS_POLICY } from 'src/modules/workflow/workflow-tools/constants/workflow-tool-access-policy.constant';
import { WorkflowBaseTool } from 'src/modules/workflow/workflow-tools/tools/workflow-base.tool';

const updateWorkflowSchema = z
  .strictObject({
    coreWorkflowId: z
      .uuid()
      .describe(
        'The core workflow UUID to update, as returned by list_workflows',
      ),
    name: z.string().trim().min(1).optional().describe('The new workflow name'),
    isPrivate: z
      .boolean()
      .optional()
      .describe(
        'true to make the workflow visible only to its creator, false to share it with the workspace',
      ),
  })
  .refine(
    ({ name, isPrivate }) => isDefined(name) || isDefined(isPrivate),
    'Pass name or isPrivate',
  );

@DefineTool({
  name: 'update_workflow',
  category: ToolCategory.WORKFLOW,
  accessPolicy: WORKFLOW_TOOL_ACCESS_POLICY,
  icon: 'IconSettingsAutomation',
  description:
    'Rename a workflow or change whether it is private. Only the fields passed change. Its trigger and steps are edited with the workflow version tools.',
})
export class UpdateWorkflowTool extends WorkflowBaseTool<
  typeof updateWorkflowSchema
> {
  readonly inputSchema = updateWorkflowSchema;

  constructor(
    private readonly coreWorkflowListService: CoreWorkflowListService,
    private readonly coreWorkflowMutationService: CoreWorkflowMutationWorkspaceService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<typeof updateWorkflowSchema>): Promise<ToolOutput> {
    const context = this.toWorkflowToolContextOrThrow(toolContext);

    try {
      const { coreWorkflowId, name, isPrivate } = parameters;
      const { workspaceId, authContext } = context;

      await this.coreWorkflowMutationService.updateWorkflow({
        workspaceId,
        authContext,
        coreWorkflowId,
        name,
        isPrivate,
      });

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

      return {
        success: true,
        message: `Updated workflow ${coreWorkflow.name}`,
        result: {
          coreWorkflowId: coreWorkflow.id,
          name: coreWorkflow.name,
          isPrivate: coreWorkflow.isPrivate,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: `Failed to update workflow: ${error.message}`,
      };
    }
  }
}
