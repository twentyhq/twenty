import { z } from 'zod';
import { ToolCategory } from 'twenty-shared/ai';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WorkflowRunStatus } from 'src/modules/workflow/common/standard-objects/workflow-run.workspace-entity';
import { WorkflowRunWorkspaceService } from 'src/modules/workflow/workflow-runner/workflow-run/workflow-run.workspace-service';
import { WorkflowRunnerWorkspaceService } from 'src/modules/workflow/workflow-runner/workspace-services/workflow-runner.workspace-service';
import { WORKFLOW_TOOL_ACCESS_POLICY } from 'src/modules/workflow/workflow-tools/constants/workflow-tool-access-policy.constant';
import { WorkflowBaseTool } from 'src/modules/workflow/workflow-tools/tools/workflow-base.tool';
import { buildWorkflowRunNotFoundOutput } from 'src/modules/workflow/workflow-tools/utils/build-workflow-run-not-found-output.util';

const retryWorkflowRunSchema = z.strictObject({
  workflowRunId: z
    .uuid()
    .describe(
      'The UUID of the FAILED workflow run to retry, from list_workflow_runs',
    ),
});

const buildRunNotRetriedOutput = ({
  workflowRunId,
  status,
}: {
  workflowRunId: string;
  status: WorkflowRunStatus;
}): ToolOutput => ({
  success: false,
  error: `Workflow run is ${status}`,
  message: `Workflow run ${workflowRunId} was not retried: it is ${status}, and only a FAILED run with steps left to run can be retried`,
});

@DefineTool({
  name: 'retry_workflow_run',
  category: ToolCategory.WORKFLOW,
  accessPolicy: WORKFLOW_TOOL_ACCESS_POLICY,
  icon: 'IconSettingsAutomation',
  isDestructive: true,
  isOpenWorld: true,
  description:
    'Retry a FAILED workflow run from its failed steps, keeping the output of the steps that succeeded. The retried steps run again with real side effects (records, emails, HTTP requests), so confirm with the user first. It runs the version the run started from: after fixing the workflow, start a new run with run_workflow_version instead. Follow it with get_workflow_run.',
})
export class RetryWorkflowRunTool extends WorkflowBaseTool<
  typeof retryWorkflowRunSchema
> {
  readonly inputSchema = retryWorkflowRunSchema;

  constructor(
    private readonly workflowRunWorkspaceService: WorkflowRunWorkspaceService,
    private readonly workflowRunnerWorkspaceService: WorkflowRunnerWorkspaceService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<typeof retryWorkflowRunSchema>): Promise<ToolOutput> {
    const context = this.toWorkflowToolContextOrThrow(toolContext);
    const { workflowRunId } = parameters;

    try {
      if (
        !(await this.workflowRunWorkspaceService.isWorkflowRunReadableByRequester(
          {
            workflowRunId,
            authContext: context.authContext,
          },
        ))
      ) {
        return buildWorkflowRunNotFoundOutput(workflowRunId);
      }

      const workflowRun =
        await this.workflowRunWorkspaceService.getWorkflowRunOrFail({
          workflowRunId,
          workspaceId: context.workspaceId,
        });

      // the runner answers a run that is not FAILED with its unchanged status, which reads like a retry once RUNNING
      if (workflowRun.status !== WorkflowRunStatus.FAILED) {
        return buildRunNotRetriedOutput({
          workflowRunId,
          status: workflowRun.status,
        });
      }

      const { status } =
        await this.workflowRunnerWorkspaceService.retryWorkflowRun(
          context.workspaceId,
          workflowRunId,
        );

      if (status !== WorkflowRunStatus.RUNNING) {
        return buildRunNotRetriedOutput({ workflowRunId, status });
      }

      return {
        success: true,
        message: `Workflow run ${workflowRunId} is running again. Call get_workflow_run with this id to follow it.`,
        result: { workflowRunId, status },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: `Failed to retry workflow run: ${error.message}`,
      };
    }
  }
}
