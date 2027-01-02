import { Injectable } from '@nestjs/common';

import { type WorkflowRunStepLog } from 'twenty-shared/workflow';

import { CreateCalendarEventTool } from 'src/engine/core-modules/tool/tools/calendar-tool/create-calendar-event-tool';
import { type ToolExecutionContext } from 'src/engine/core-modules/tool/types/tool-execution-context.type';
import { type ToolInput } from 'src/engine/core-modules/tool/types/tool-input.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { buildCreateCalendarEventStepLog } from 'src/modules/workflow/workflow-executor/workflow-actions/create-calendar-event/utils/build-create-calendar-event-step-log.util';
import { type WorkflowStepTool } from 'src/modules/workflow/workflow-executor/workflow-actions/tool-backed/types/workflow-step-tool.type';
import { ToolBackedWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/tool-backed/tool-backed.workflow-action';
import { type WorkflowCreateCalendarEventAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import { WorkflowRunStepLogWorkspaceService } from 'src/modules/workflow/workflow-runner/workflow-run/workflow-run-step-log.workspace-service';

@Injectable()
export class CreateCalendarEventWorkflowAction extends ToolBackedWorkflowAction<
  WorkflowCreateCalendarEventAction['settings']['input']
> {
  constructor(
    private readonly createCalendarEventTool: CreateCalendarEventTool,
    workflowRunStepLogService: WorkflowRunStepLogWorkspaceService,
  ) {
    super(CreateCalendarEventWorkflowAction.name, workflowRunStepLogService);
  }

  protected getTool(): WorkflowStepTool {
    return this.createCalendarEventTool;
  }

  // The event goes on the account picked in the step, so the run is not held to the acting member's own accounts
  protected override executeTool(
    toolInput: ToolInput,
    context: ToolExecutionContext,
  ): Promise<ToolOutput> {
    return this.getTool().executeWorkflowStep(toolInput, context);
  }

  protected buildStepLog({
    input,
    output,
    durationMs,
  }: {
    input: WorkflowCreateCalendarEventAction['settings']['input'];
    output: ToolOutput;
    durationMs: number;
  }): WorkflowRunStepLog {
    return buildCreateCalendarEventStepLog({ input, output, durationMs });
  }
}
