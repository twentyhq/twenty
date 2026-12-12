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

const stopWorkflowRunSchema = z.strictObject({
  workflowRunId: z
    .uuid()
    .describe('The UUID of the workflow run to stop, from list_workflow_runs'),
});

const STOPPED_STATUSES: WorkflowRunStatus[] = [
  WorkflowRunStatus.STOPPING,
  WorkflowRunStatus.STOPPED,
];

@DefineTool({
  name: 'stop_workflow_run',
  category: ToolCategory.WORKFLOW,
  accessPolicy: WORKFLOW_TOOL_ACCESS_POLICY,
  icon: 'IconSettingsAutomation',
  isDestructive: true,
  description:
    'Stop an ENQUEUED or RUNNING workflow run. Steps already done are not undone; a run with a step in progress first goes STOPPING, then STOPPED once that step ends. To stop future runs, deactivate the workflow version instead.',
})
export class StopWorkflowRunTool extends WorkflowBaseTool<
  typeof stopWorkflowRunSchema
> {
  readonly inputSchema = stopWorkflowRunSchema;

  constructor(
    private readonly workflowRunWorkspaceService: WorkflowRunWorkspaceService,
    private readonly workflowRunnerWorkspaceService: WorkflowRunnerWorkspaceService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<typeof stopWorkflowRunSchema>): Promise<ToolOutput> {
    const context = this.toWorkflowToolContextOrThrow(toolContext);
    const { workflowRunId } = parameters;

    try {
      if (
        !(await this.workflowRunWorkspaceService.isWorkflowRunReadableByRequester(
          workflowRunId,
          context.authContext,
        ))
      ) {
        return buildWorkflowRunNotFoundOutput(workflowRunId);
      }

      const { status } =
        await this.workflowRunnerWorkspaceService.stopWorkflowRun(
          context.workspaceId,
          workflowRunId,
        );

      if (!STOPPED_STATUSES.includes(status)) {
        return {
          success: false,
          error: `Workflow run is ${status}`,
          message: `Workflow run ${workflowRunId} was not stopped: it is ${status}, and only ENQUEUED or RUNNING runs can be stopped`,
        };
      }

      return {
        success: true,
        message: `Workflow run ${workflowRunId} is ${status}`,
        result: { workflowRunId, status },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: `Failed to stop workflow run: ${error.message}`,
      };
    }
  }
}
