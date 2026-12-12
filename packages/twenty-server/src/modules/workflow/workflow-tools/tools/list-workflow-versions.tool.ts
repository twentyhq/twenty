import { z } from 'zod';
import { ToolCategory } from 'twenty-shared/ai';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { CoreWorkflowVersionListService } from 'src/engine/core-modules/workflow/services/core-workflow-version-list.service';
import { WORKFLOW_TOOL_ACCESS_POLICY } from 'src/modules/workflow/workflow-tools/constants/workflow-tool-access-policy.constant';
import { WorkflowBaseTool } from 'src/modules/workflow/workflow-tools/tools/workflow-base.tool';

const listWorkflowVersionsSchema = z.strictObject({
  coreWorkflowId: z
    .uuid()
    .describe(
      'The core workflow UUID whose versions to list, as returned by list_workflows',
    ),
});

@DefineTool({
  name: 'list_workflow_versions',
  category: ToolCategory.WORKFLOW,
  accessPolicy: WORKFLOW_TOOL_ACCESS_POLICY,
  icon: 'IconSettingsAutomation',
  isReadOnly: true,
  description:
    'List the versions of a workflow in creation order, with their coreWorkflowVersionId, name and status (DRAFT, ACTIVE, DEACTIVATED or ARCHIVED). Use it to find the version to duplicate, run, activate or discard. get_workflow_current_version returns the steps of the version being edited.',
})
export class ListWorkflowVersionsTool extends WorkflowBaseTool<
  typeof listWorkflowVersionsSchema
> {
  readonly inputSchema = listWorkflowVersionsSchema;

  constructor(
    private readonly coreWorkflowVersionListService: CoreWorkflowVersionListService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<typeof listWorkflowVersionsSchema>): Promise<ToolOutput> {
    const context = this.toWorkflowToolContextOrThrow(toolContext);

    try {
      const coreWorkflowVersions =
        await this.coreWorkflowVersionListService.findManyByCoreWorkflowId({
          workspaceId: context.workspaceId,
          callerApplication: undefined,
          coreWorkflowId: parameters.coreWorkflowId,
        });

      // a workflow always keeps at least one version, so none means it is missing or hidden from the caller
      if (coreWorkflowVersions.length === 0) {
        return {
          success: false,
          error: 'Workflow not found',
          message: `No workflow found with core ID ${parameters.coreWorkflowId}`,
        };
      }

      return {
        success: true,
        message: `Found ${coreWorkflowVersions.length} versions of workflow ${parameters.coreWorkflowId}`,
        result: {
          workflowVersions: coreWorkflowVersions.map((coreWorkflowVersion) => ({
            coreWorkflowVersionId: coreWorkflowVersion.id,
            name: coreWorkflowVersion.label,
            status: coreWorkflowVersion.status,
            createdAt: coreWorkflowVersion.createdAt,
            updatedAt: coreWorkflowVersion.updatedAt,
          })),
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: `Failed to list workflow versions: ${error.message}`,
      };
    }
  }
}
