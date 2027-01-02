import { Injectable } from '@nestjs/common';

import { type WorkflowRunStepLog } from 'twenty-shared/workflow';

import { HttpTool } from 'src/engine/core-modules/tool/tools/http-tool/http-tool';
import { type ToolExecutionContext } from 'src/engine/core-modules/tool/types/tool-execution-context.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type Tool } from 'src/engine/core-modules/tool/types/tool.type';
import { type WorkflowRunInfo } from 'src/modules/workflow/workflow-executor/types/workflow-action-input.type';
import { buildHttpRequestStepLog } from 'src/modules/workflow/workflow-executor/workflow-actions/http-request/utils/build-http-request-step-log.util';
import { ToolBackedWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/tool-backed/tool-backed.workflow-action';
import { type WorkflowHttpRequestAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import { WorkflowRunStepLogWorkspaceService } from 'src/modules/workflow/workflow-runner/workflow-run/workflow-run-step-log.workspace-service';

@Injectable()
export class HttpRequestWorkflowAction extends ToolBackedWorkflowAction<
  WorkflowHttpRequestAction['settings']['input']
> {
  constructor(
    private readonly httpTool: HttpTool,
    workflowRunStepLogService: WorkflowRunStepLogWorkspaceService,
  ) {
    super(HttpRequestWorkflowAction.name, workflowRunStepLogService);
  }

  protected getTool(): Tool {
    return this.httpTool;
  }

  protected override async buildToolExecutionContext(
    runInfo: WorkflowRunInfo,
    stepId: string,
  ): Promise<ToolExecutionContext> {
    return {
      workspaceId: runInfo.workspaceId,
      workflowRunId: runInfo.workflowRunId,
      workflowStepId: stepId,
      outboundRequestSource: 'workflow-http',
    };
  }

  protected buildStepLog({
    input,
    output,
    durationMs,
  }: {
    input: WorkflowHttpRequestAction['settings']['input'];
    output: ToolOutput;
    durationMs: number;
  }): WorkflowRunStepLog {
    return buildHttpRequestStepLog({ input, output, durationMs });
  }
}
