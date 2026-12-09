import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { WorkflowVersionStatus as CoreWorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { ToolCategory } from 'twenty-shared/ai';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WORKFLOW_TOOL_ACCESS_POLICY } from 'src/modules/workflow/workflow-tools/constants/workflow-tool-access-policy.constant';
import { WorkflowBaseTool } from 'src/modules/workflow/workflow-tools/tools/workflow-base.tool';
import { CoreWorkflowListService } from 'src/engine/core-modules/workflow/services/core-workflow-list.service';
import { CoreWorkflowVersionListService } from 'src/engine/core-modules/workflow/services/core-workflow-version-list.service';

const getWorkflowCurrentVersionSchema = z.object({
  coreWorkflowId: z
    .string()
    .uuid()
    .describe(
      'The core workflow UUID to get the current version for, as returned by list_workflows',
    ),
});

type GetWorkflowCurrentVersionInput = z.infer<
  typeof getWorkflowCurrentVersionSchema
>;

@DefineTool({
  name: 'get_workflow_current_version',
  category: ToolCategory.WORKFLOW,
  accessPolicy: WORKFLOW_TOOL_ACCESS_POLICY,
  icon: 'IconSettingsAutomation',
  isReadOnly: true,
  description:
    'Get the current version of a workflow. Returns the draft version if one exists, otherwise the last published version. Returns a core workflow version ID (coreWorkflowVersionId), which the editing tools expect.',
})
export class GetWorkflowCurrentVersionTool extends WorkflowBaseTool<
  typeof getWorkflowCurrentVersionSchema
> {
  readonly inputSchema = getWorkflowCurrentVersionSchema;

  constructor(
    private readonly coreWorkflowListService: CoreWorkflowListService,
    private readonly coreWorkflowVersionListService: CoreWorkflowVersionListService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<
    typeof getWorkflowCurrentVersionSchema
  >): Promise<ToolOutput> {
    const context = this.toWorkflowToolContext(toolContext);

    try {
      const { workspaceId } = context;
      const { coreWorkflowId } = parameters;

      const coreWorkflow = await this.coreWorkflowListService.findOneById({
        workspaceId,
        callerApplication: undefined,
        coreWorkflowId,
      });

      if (!isDefined(coreWorkflow)) {
        return {
          success: false,
          message: `Workflow ${coreWorkflowId} not found`,
          error: `Workflow ${coreWorkflowId} not found`,
        };
      }

      const coreWorkflowVersions =
        await this.coreWorkflowVersionListService.findManyByCoreWorkflowId({
          workspaceId,
          callerApplication: undefined,
          coreWorkflowId,
        });

      const currentVersion =
        coreWorkflowVersions.find(
          (version) => version.status === CoreWorkflowVersionStatus.DRAFT,
        ) ??
        coreWorkflowVersions.find(
          (version) => version.status === CoreWorkflowVersionStatus.ACTIVE,
        ) ??
        coreWorkflowVersions.find(
          (version) => version.status === CoreWorkflowVersionStatus.DEACTIVATED,
        );

      if (!isDefined(currentVersion)) {
        return {
          success: false,
          message: `Workflow ${coreWorkflowId} has no draft, active or deactivated version`,
          error: `Workflow ${coreWorkflowId} has no draft, active or deactivated version`,
        };
      }

      const coreWorkflowVersion =
        await this.coreWorkflowVersionListService.findOneByCoreWorkflowVersionId(
          {
            workspaceId,
            callerApplication: undefined,
            coreWorkflowVersionId: currentVersion.id,
          },
        );

      if (!isDefined(coreWorkflowVersion)) {
        return {
          success: false,
          message: `Workflow version ${currentVersion.id} not found`,
          error: `Workflow version ${currentVersion.id} not found`,
        };
      }

      return {
        success: true,
        message: `Found the ${coreWorkflowVersion.status} version of workflow ${coreWorkflowId}`,
        result: {
          coreWorkflowVersionId: coreWorkflowVersion.id,
          name: coreWorkflowVersion.label,
          status: coreWorkflowVersion.status,
          trigger: coreWorkflowVersion.trigger,
          steps: coreWorkflowVersion.steps,
          coreWorkflowId,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: `Failed to get workflow current version: ${error.message}`,
      };
    }
  }
}
