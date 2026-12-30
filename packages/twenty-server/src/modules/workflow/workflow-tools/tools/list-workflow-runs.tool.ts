import { ItemPermissionFlag } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { type FindOptionsWhere } from 'typeorm';
import { z } from 'zod';

import {
  WorkflowRunStatus,
  type WorkflowRunWorkspaceEntity,
} from 'src/modules/workflow/common/standard-objects/workflow-run.workspace-entity';
import { ToolCategory } from 'twenty-shared/ai';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WORKFLOW_TOOL_AUTH_PRINCIPALS } from 'src/modules/workflow/workflow-tools/constants/workflow-tool-auth-principals.constant';
import { WorkflowBaseTool } from 'src/modules/workflow/workflow-tools/tools/workflow-base.tool';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

const listWorkflowRunsSchema = z.strictObject({
  coreWorkflowId: z
    .uuid()
    .optional()
    .describe(
      'Filter runs by the core workflow UUID they belong to, as returned by list_workflows',
    ),
  status: z
    .nativeEnum(WorkflowRunStatus)
    .optional()
    .describe(
      'Filter runs by status (e.g. FAILED to find runs that need troubleshooting)',
    ),
  limit: z
    .number()
    .int()
    .min(1)
    .max(MAX_LIMIT)
    .optional()
    .describe(`Maximum number of runs to return (default ${DEFAULT_LIMIT})`),
});

@DefineTool({
  name: 'list_workflow_runs',
  category: ToolCategory.WORKFLOW,
  accessPolicy: {
    authPrincipals: WORKFLOW_TOOL_AUTH_PRINCIPALS,
    requiredPermissionFlags: [ItemPermissionFlag.WORKFLOW_READ],
    acceptsPermissionOnOneItem: true,
  },
  icon: 'IconSettingsAutomation',
  isReadOnly: true,
  description:
    'List workflow runs, optionally filtered by core workflow and/or status, ordered from most to least recent. Use this to find the relevant run (for example the latest failed run of a workflow) before inspecting it in detail with get_workflow_run.',
})
export class ListWorkflowRunsTool extends WorkflowBaseTool<
  typeof listWorkflowRunsSchema
> {
  readonly inputSchema = listWorkflowRunsSchema;

  constructor(private readonly workspaceOrmManager: WorkspaceOrmManager) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<typeof listWorkflowRunsSchema>): Promise<ToolOutput> {
    const context = this.toWorkflowToolContextOrThrow(toolContext);

    try {
      return await this.workspaceOrmManager.executeInWorkspaceContext(
        async () => {
          const workflowRunRepository =
            this.workspaceOrmManager.getRepository<WorkflowRunWorkspaceEntity>(
              'workflowRun',
            );

          const where: FindOptionsWhere<WorkflowRunWorkspaceEntity> = {};

          if (isDefined(parameters.coreWorkflowId)) {
            where.coreWorkflowId = parameters.coreWorkflowId;
          }

          if (isDefined(parameters.status)) {
            where.status = parameters.status;
          }

          const workflowRuns = await workflowRunRepository.find({
            where,
            order: { createdAt: 'DESC' },
            take: parameters.limit ?? DEFAULT_LIMIT,
          });

          return {
            success: true,
            message: `Found ${workflowRuns.length} workflow runs`,
            result: {
              workflowRuns: workflowRuns.map((workflowRun) => ({
                id: workflowRun.id,
                name: workflowRun.name,
                status: workflowRun.status,
                error: workflowRun.state?.workflowRunError,
                startedAt: workflowRun.startedAt,
                endedAt: workflowRun.endedAt,
                coreWorkflowId: workflowRun.coreWorkflowId,
                coreWorkflowVersionId: workflowRun.coreWorkflowVersionId,
              })),
            },
          };
        },
        context.authContext,
      );
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: `Failed to list workflow runs: ${error.message}`,
      };
    }
  }
}
