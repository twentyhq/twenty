import { ItemPermissionFlag } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { ToolCategory } from 'twenty-shared/ai';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WORKFLOW_TOOL_AUTH_PRINCIPALS } from 'src/modules/workflow/workflow-tools/constants/workflow-tool-auth-principals.constant';
import { WorkflowBaseTool } from 'src/modules/workflow/workflow-tools/tools/workflow-base.tool';
import { CoreWorkflowVersionListService } from 'src/engine/core-modules/workflow/services/core-workflow-version-list.service';
import { CoreWorkflowVersionRunService } from 'src/engine/core-modules/workflow/services/core-workflow-version-run.service';
import {
  WorkflowVersionStepException,
  WorkflowVersionStepExceptionCode,
} from 'src/modules/workflow/common/exceptions/workflow-version-step.exception';
import { findCurrentCoreWorkflowVersion } from 'src/modules/workflow/workflow-tools/utils/find-current-core-workflow-version.util';

const runWorkflowSchema = z
  .strictObject({
    coreWorkflowId: z
      .uuid()
      .optional()
      .describe(
        'The workflow to run, as returned by list_workflows. Runs its current version: the draft if there is one, which is how a workflow is tested before activating it, else the published version.',
      ),
    coreWorkflowVersionId: z
      .uuid()
      .optional()
      .describe(
        'A specific version to run instead of the current one, as get_workflow lists it',
      ),
    payload: z
      .record(z.string(), z.unknown())
      .optional()
      .describe(
        'The trigger output the steps read as {{trigger.*}}. Omit for manual and scheduled triggers, as the Test button does. For a webhook trigger pass the request body; for a database event trigger pass { "properties": { "after": <record> } } ({ "properties": { "before": <record> } } for deleted events).',
      ),
  })
  .refine(
    ({ coreWorkflowId, coreWorkflowVersionId }) =>
      isDefined(coreWorkflowId) || isDefined(coreWorkflowVersionId),
    'Pass coreWorkflowId, or coreWorkflowVersionId for a specific version',
  );

@DefineTool({
  name: 'run_workflow',
  category: ToolCategory.WORKFLOW,
  accessPolicy: {
    authPrincipals: WORKFLOW_TOOL_AUTH_PRINCIPALS,
    requiredPermissionFlags: [ItemPermissionFlag.WORKFLOW_RUN],
    acceptsPermissionOnOneItem: true,
  },
  icon: 'IconSettingsAutomation',
  isDestructive: true,
  isOpenWorld: true,
  description:
    'Run a workflow now, the same way the Test button in the workflow builder does. The run has real side effects: records are created or updated, emails are sent and HTTP requests are made, so confirm with the user before running a workflow that has them. The run is queued and executes in the background: follow it with get_workflow_run, which returns each step status, output and error.',
})
export class RunWorkflowTool extends WorkflowBaseTool<
  typeof runWorkflowSchema
> {
  readonly inputSchema = runWorkflowSchema;

  constructor(
    private readonly coreWorkflowVersionRunService: CoreWorkflowVersionRunService,
    private readonly coreWorkflowVersionListService: CoreWorkflowVersionListService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<typeof runWorkflowSchema>): Promise<ToolOutput> {
    const context = this.toWorkflowToolContextOrThrow(toolContext);

    const { authContext } = context;

    if (!isUserAuthContext(authContext)) {
      return {
        success: false,
        error: 'Only a signed-in workspace member can run a workflow',
        message:
          'Failed to run workflow: only a signed-in workspace member can run a workflow',
      };
    }

    try {
      const coreWorkflowVersionId =
        parameters.coreWorkflowVersionId ??
        (await this.findCurrentVersionIdOrThrow({
          workspaceId: context.workspaceId,
          coreWorkflowId: parameters.coreWorkflowId,
        }));

      const { workflowRunId } = await this.coreWorkflowVersionRunService.run({
        authContext,
        coreWorkflowVersionId,
        payload: parameters.payload,
      });

      return {
        success: true,
        message: `Workflow run ${workflowRunId} started. Call get_workflow_run with this id to follow it.`,
        result: { workflowRunId, coreWorkflowVersionId },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: `Failed to run workflow: ${error.message}`,
      };
    }
  }

  private async findCurrentVersionIdOrThrow({
    workspaceId,
    coreWorkflowId,
  }: {
    workspaceId: string;
    coreWorkflowId: string | undefined;
  }): Promise<string> {
    if (!isDefined(coreWorkflowId)) {
      throw new WorkflowVersionStepException(
        'Pass coreWorkflowId, or coreWorkflowVersionId for a specific version',
        WorkflowVersionStepExceptionCode.INVALID_REQUEST,
      );
    }

    const currentVersion = findCurrentCoreWorkflowVersion(
      await this.coreWorkflowVersionListService.findManyByCoreWorkflowId({
        workspaceId,
        callerApplication: undefined,
        coreWorkflowId,
      }),
    );

    if (!isDefined(currentVersion)) {
      throw new WorkflowVersionStepException(
        `Workflow ${coreWorkflowId} not found`,
        WorkflowVersionStepExceptionCode.NOT_FOUND,
      );
    }

    return currentVersion.id;
  }
}
