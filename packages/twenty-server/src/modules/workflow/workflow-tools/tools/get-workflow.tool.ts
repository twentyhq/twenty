import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WorkflowVersionStatus as CoreWorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { CoreWorkflowLifecycleWorkspaceService } from 'src/engine/core-modules/workflow/services/core-workflow-lifecycle.workspace-service';
import { CoreWorkflowListService } from 'src/engine/core-modules/workflow/services/core-workflow-list.service';
import { CoreWorkflowVersionListService } from 'src/engine/core-modules/workflow/services/core-workflow-version-list.service';
import { WORKFLOW_TOOL_ACCESS_POLICY } from 'src/modules/workflow/workflow-tools/constants/workflow-tool-access-policy.constant';
import { WorkflowBaseTool } from 'src/modules/workflow/workflow-tools/tools/workflow-base.tool';
import { buildWorkflowValidationReport } from 'src/modules/workflow/workflow-tools/utils/build-workflow-validation-report.util';
import { findCurrentCoreWorkflowVersion } from 'src/modules/workflow/workflow-tools/utils/find-current-core-workflow-version.util';
import { resolveCoreWorkflowIdOrThrow } from 'src/modules/workflow/workflow-tools/utils/resolve-core-workflow-id-or-throw.util';

const getWorkflowSchema = z
  .strictObject({
    coreWorkflowId: z
      .uuid()
      .optional()
      .describe(
        'The workflow to read, as returned by list_workflows. Its current version is returned: the draft if there is one, else the published version.',
      ),
    coreWorkflowVersionId: z
      .uuid()
      .optional()
      .describe(
        'A specific version to read instead of the current one, from the versions this tool lists',
      ),
  })
  .refine(
    ({ coreWorkflowId, coreWorkflowVersionId }) =>
      isDefined(coreWorkflowId) || isDefined(coreWorkflowVersionId),
    'Pass coreWorkflowId, or coreWorkflowVersionId for a specific version',
  );

@DefineTool({
  name: 'get_workflow',
  category: ToolCategory.WORKFLOW,
  accessPolicy: WORKFLOW_TOOL_ACCESS_POLICY,
  icon: 'IconSettingsAutomation',
  isReadOnly: true,
  description: `Read a workflow: its name, every version (DRAFT, ACTIVE, DEACTIVATED or ARCHIVED, in creation order) and the full graph of one version.

The version returned is the draft if there is one, else the published version, unless coreWorkflowVersionId names another. Its trigger and steps come in the exact shape save_workflow accepts, connections included (each step's nextStepIds, IF_ELSE branches and ITERATOR loop settings), and each step carries its settings.outputSchema. issues lists what must be fixed before that version can be activated, and warnings what looks wrong but does not block it.

To edit, change the graph and send it back whole to save_workflow. To restore an older version, read it here and save its trigger and steps.`,
})
export class GetWorkflowTool extends WorkflowBaseTool<
  typeof getWorkflowSchema
> {
  readonly inputSchema = getWorkflowSchema;

  constructor(
    private readonly coreWorkflowListService: CoreWorkflowListService,
    private readonly coreWorkflowVersionListService: CoreWorkflowVersionListService,
    private readonly coreWorkflowLifecycleService: CoreWorkflowLifecycleWorkspaceService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<typeof getWorkflowSchema>): Promise<ToolOutput> {
    const { workspaceId } = this.toWorkflowToolContextOrThrow(toolContext);

    try {
      const coreWorkflowId = await resolveCoreWorkflowIdOrThrow({
        coreWorkflowVersionListService: this.coreWorkflowVersionListService,
        workspaceId,
        ...parameters,
      });

      const [coreWorkflow, coreWorkflowVersions] = await Promise.all([
        this.coreWorkflowListService.findOneById({
          workspaceId,
          callerApplication: undefined,
          coreWorkflowId,
        }),
        this.coreWorkflowVersionListService.findManyByCoreWorkflowId({
          workspaceId,
          callerApplication: undefined,
          coreWorkflowId,
        }),
      ]);

      const version = isDefined(parameters.coreWorkflowVersionId)
        ? coreWorkflowVersions.find(
            ({ id }) => id === parameters.coreWorkflowVersionId,
          )
        : findCurrentCoreWorkflowVersion(coreWorkflowVersions);

      // the version list carries no trigger or steps
      const versionContent = isDefined(version)
        ? await this.coreWorkflowVersionListService.findOneByCoreWorkflowVersionId(
            {
              workspaceId,
              callerApplication: undefined,
              coreWorkflowVersionId: version.id,
            },
          )
        : null;

      if (
        !isDefined(coreWorkflow) ||
        !isDefined(version) ||
        !isDefined(versionContent)
      ) {
        return {
          success: false,
          error: 'Workflow not found',
          message: `No workflow found with core ID ${coreWorkflowId}`,
        };
      }

      const validationReport = buildWorkflowValidationReport(
        await this.coreWorkflowLifecycleService.validateCoreWorkflowVersion({
          workspaceId,
          coreWorkflowVersionId: version.id,
        }),
      );

      const hasActiveVersion = coreWorkflowVersions.some(
        ({ status }) => status === CoreWorkflowVersionStatus.ACTIVE,
      );
      const summary = `Found the ${version.status} version of workflow "${coreWorkflow.name}"`;

      return {
        success: true,
        message: hasActiveVersion
          ? summary
          : `${summary}. No version is active, so matching events will not start this workflow automatically.`,
        result: {
          coreWorkflowId,
          name: coreWorkflow.name,
          isPrivate: coreWorkflow.isPrivate,
          version: {
            coreWorkflowVersionId: version.id,
            name: version.label,
            status: version.status,
            trigger: versionContent.trigger,
            steps: versionContent.steps,
            ...validationReport,
          },
          versions: coreWorkflowVersions.map((coreWorkflowVersion) => ({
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
        message: `Failed to get workflow: ${error.message}`,
      };
    }
  }
}
