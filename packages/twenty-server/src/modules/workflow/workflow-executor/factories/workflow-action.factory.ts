import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/interfaces/workflow-action.interface';

import {
  WorkflowStepExecutorException,
  WorkflowStepExecutorExceptionCode,
} from 'src/modules/workflow/workflow-executor/exceptions/workflow-step-executor.exception';
import { AiAgentWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/ai-agent/ai-agent.workflow-action';
import { ClassifyWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/classify/classify.workflow-action';
import { CodeWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/code/code.workflow-action';
import { DelayWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/delay/delay.workflow-action';
import { EmptyWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/empty/empty.workflow-action';
import { FilterWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/filter/filter.workflow-action';
import { FormWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/form/form.workflow-action';
import { HttpRequestWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/http-request/http-request.workflow-action';
import { IfElseWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/if-else/if-else.workflow-action';
import { CreateCalendarEventWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/create-calendar-event/create-calendar-event.workflow-action';
import { IteratorWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/iterator/iterator.workflow-action';
import { McpToolWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/mcp-tool/mcp-tool.workflow-action';
import { LogicFunctionWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/logic-function/logic-function.workflow-action';
import { DraftEmailWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/mail-sender/draft-email.workflow-action';
import { SendEmailWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/mail-sender/send-email.workflow-action';
import { SendChatMessageWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/send-chat-message/send-chat-message.workflow-action';
import { CreateRecordWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/record-crud/create-record.workflow-action';
import { DeleteRecordWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/record-crud/delete-record.workflow-action';
import { FindRecordsWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/record-crud/find-records.workflow-action';
import { PickRecordWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/record-crud/pick-record.workflow-action';
import { UpdateRecordWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/record-crud/update-record.workflow-action';
import { WaitForEventWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/wait-for-event/wait-for-event.workflow-action';
import { UpsertRecordWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/record-crud/upsert-record.workflow-action';
import { type WorkflowAction as WorkflowStep } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

@Injectable()
export class WorkflowActionFactory {
  private readonly workflowActionByStepType: {
    [TType in WorkflowStep['type']]: WorkflowAction<
      Extract<WorkflowStep, { type: TType }>
    >;
  };

  constructor(
    codeWorkflowAction: CodeWorkflowAction,
    logicFunctionWorkflowAction: LogicFunctionWorkflowAction,
    mcpToolWorkflowAction: McpToolWorkflowAction,
    createRecordWorkflowAction: CreateRecordWorkflowAction,
    upsertRecordWorkflowAction: UpsertRecordWorkflowAction,
    updateRecordWorkflowAction: UpdateRecordWorkflowAction,
    deleteRecordWorkflowAction: DeleteRecordWorkflowAction,
    findRecordsWorkflowAction: FindRecordsWorkflowAction,
    pickRecordWorkflowAction: PickRecordWorkflowAction,
    formWorkflowAction: FormWorkflowAction,
    filterWorkflowAction: FilterWorkflowAction,
    ifElseWorkflowAction: IfElseWorkflowAction,
    iteratorWorkflowAction: IteratorWorkflowAction,
    httpRequestWorkflowAction: HttpRequestWorkflowAction,
    sendEmailWorkflowAction: SendEmailWorkflowAction,
    draftEmailWorkflowAction: DraftEmailWorkflowAction,
    sendChatMessageWorkflowAction: SendChatMessageWorkflowAction,
    createCalendarEventWorkflowAction: CreateCalendarEventWorkflowAction,
    aiAgentWorkflowAction: AiAgentWorkflowAction,
    classifyWorkflowAction: ClassifyWorkflowAction,
    emptyWorkflowAction: EmptyWorkflowAction,
    delayWorkflowAction: DelayWorkflowAction,
    waitForEventWorkflowAction: WaitForEventWorkflowAction,
  ) {
    this.workflowActionByStepType = {
      CODE: codeWorkflowAction,
      LOGIC_FUNCTION: logicFunctionWorkflowAction,
      MCP_TOOL: mcpToolWorkflowAction,
      SEND_EMAIL: sendEmailWorkflowAction,
      DRAFT_EMAIL: draftEmailWorkflowAction,
      SEND_CHAT_MESSAGE: sendChatMessageWorkflowAction,
      CREATE_CALENDAR_EVENT: createCalendarEventWorkflowAction,
      CREATE_RECORD: createRecordWorkflowAction,
      UPSERT_RECORD: upsertRecordWorkflowAction,
      UPDATE_RECORD: updateRecordWorkflowAction,
      DELETE_RECORD: deleteRecordWorkflowAction,
      FIND_RECORDS: findRecordsWorkflowAction,
      PICK_RECORD: pickRecordWorkflowAction,
      FORM: formWorkflowAction,
      FILTER: filterWorkflowAction,
      IF_ELSE: ifElseWorkflowAction,
      ITERATOR: iteratorWorkflowAction,
      HTTP_REQUEST: httpRequestWorkflowAction,
      AI_AGENT: aiAgentWorkflowAction,
      CLASSIFY: classifyWorkflowAction,
      EMPTY: emptyWorkflowAction,
      DELAY: delayWorkflowAction,
      WAIT_FOR_EVENT: waitForEventWorkflowAction,
    };
  }

  get(stepType: WorkflowStep['type']): WorkflowAction {
    const workflowAction: WorkflowAction | undefined =
      this.workflowActionByStepType[stepType];

    if (!isDefined(workflowAction)) {
      throw new WorkflowStepExecutorException(
        `Workflow step executor not found for step type '${stepType}'`,
        WorkflowStepExecutorExceptionCode.INVALID_STEP_TYPE,
      );
    }

    return workflowAction;
  }
}
