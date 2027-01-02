import {
  type WorkflowAction,
  type WorkflowActionType,
  type WorkflowTrigger,
  type WorkflowTriggerType,
} from '@/workflow/types/Workflow';
import { getStepDefinitionOrThrow } from '@/workflow/utils/getStepDefinitionOrThrow';
import { WorkflowEditActionAiAgent } from '@/workflow/workflow-steps/workflow-actions/ai-agent-action/components/WorkflowEditActionAiAgent';
import { WorkflowEditActionClassify } from '@/workflow/workflow-steps/workflow-actions/classify-action/components/WorkflowEditActionClassify';
import { WorkflowActionCode } from '@/workflow/workflow-steps/workflow-actions/code-action/components/WorkflowActionCode';
import { WorkflowEditActionCreateCalendarEvent } from '@/workflow/workflow-steps/workflow-actions/components/WorkflowEditActionCreateCalendarEvent';
import { WorkflowEditActionSendChatMessage } from '@/workflow/workflow-steps/workflow-actions/send-chat-message-action/components/WorkflowEditActionSendChatMessage';
import { WorkflowEditActionCreateRecord } from '@/workflow/workflow-steps/workflow-actions/components/WorkflowEditActionCreateRecord';
import { WorkflowEditActionDeleteRecord } from '@/workflow/workflow-steps/workflow-actions/components/WorkflowEditActionDeleteRecord';
import { WorkflowEditActionEmpty } from '@/workflow/workflow-steps/workflow-actions/components/WorkflowEditActionEmpty';
import { WorkflowEditActionEmailBase } from '@/workflow/workflow-steps/workflow-actions/components/WorkflowEditActionEmailBase';
import { WorkflowEditActionUpdateRecord } from '@/workflow/workflow-steps/workflow-actions/components/WorkflowEditActionUpdateRecord';
import { WorkflowEditActionUpsertRecord } from '@/workflow/workflow-steps/workflow-actions/components/WorkflowEditActionUpsertRecord';
import { WorkflowEditActionDelay } from '@/workflow/workflow-steps/workflow-actions/delay-actions/components/WorkflowEditActionDelay';
import { WorkflowEditActionWaitForEvent } from '@/workflow/workflow-steps/workflow-actions/wait-for-event-action/components/WorkflowEditActionWaitForEvent';
import { WorkflowEditActionFilter } from '@/workflow/workflow-steps/workflow-actions/filter-action/components/WorkflowEditActionFilter';
import { WorkflowEditActionFindRecords } from '@/workflow/workflow-steps/workflow-actions/find-records-action/components/WorkflowEditActionFindRecords';
import { WorkflowEditActionFormBuilder } from '@/workflow/workflow-steps/workflow-actions/form-action/components/WorkflowEditActionFormBuilder';
import { WorkflowEditActionHttpRequest } from '@/workflow/workflow-steps/workflow-actions/http-request-action/components/WorkflowEditActionHttpRequest';
import { WorkflowEditActionIfElse } from '@/workflow/workflow-steps/workflow-actions/if-else-action/components/WorkflowEditActionIfElse';
import { WorkflowEditActionIterator } from '@/workflow/workflow-steps/workflow-actions/iterator-action/components/WorkflowEditActionIterator';
import { WorkflowEditActionLogicFunction } from '@/workflow/workflow-steps/workflow-actions/logic-function-action/components/WorkflowEditActionLogicFunction';
import { WorkflowEditActionMcpTool } from '@/workflow/workflow-steps/workflow-actions/mcp-tool-action/components/WorkflowEditActionMcpTool';
import { WorkflowEditActionPickRecord } from '@/workflow/workflow-steps/workflow-actions/pick-record-action/components/WorkflowEditActionPickRecord';
import { WorkflowEditTriggerAppEventForm } from '@/workflow/workflow-trigger/components/WorkflowEditTriggerAppEventForm';
import { WorkflowEditTriggerCronForm } from '@/workflow/workflow-trigger/components/WorkflowEditTriggerCronForm';
import { WorkflowEditTriggerDatabaseEventForm } from '@/workflow/workflow-trigger/components/WorkflowEditTriggerDatabaseEventForm';
import { WorkflowEditTriggerManual } from '@/workflow/workflow-trigger/components/WorkflowEditTriggerManual';
import { WorkflowEditTriggerWebhookForm } from '@/workflow/workflow-trigger/components/WorkflowEditTriggerWebhookForm';
import { type WorkflowActionEditorProps } from '@/workflow/workflow-steps/workflow-actions/types/WorkflowActionEditorProps';
import { type WorkflowTriggerEditorProps } from '@/workflow/workflow-trigger/types/WorkflowTriggerEditorProps';
import { type ComponentType } from 'react';
import { isDefined } from 'twenty-shared/utils';

type WorkflowTriggerOptions =
  WorkflowTriggerEditorProps<WorkflowTrigger>['triggerOptions'];

type WorkflowActionOptions =
  WorkflowActionEditorProps<WorkflowAction>['actionOptions'];

type WorkflowStepDetailProps = {
  stepId: string;
  trigger: WorkflowTrigger | null;
  steps: Array<WorkflowAction> | null;
} & WorkflowTriggerOptions &
  WorkflowActionOptions;

type TriggerEditorProps<TTrigger extends WorkflowTrigger> = {
  trigger: TTrigger;
  triggerOptions: WorkflowTriggerOptions;
};

type ActionEditorProps<TAction extends WorkflowAction> = {
  action: TAction;
  actionOptions: WorkflowActionOptions;
  triggerType: WorkflowTriggerType | undefined;
};

const TRIGGER_EDITORS: {
  [TType in WorkflowTriggerType]: ComponentType<
    TriggerEditorProps<Extract<WorkflowTrigger, { type: TType }>>
  >;
} = {
  DATABASE_EVENT: WorkflowEditTriggerDatabaseEventForm,
  MANUAL: WorkflowEditTriggerManual,
  WEBHOOK: WorkflowEditTriggerWebhookForm,
  CRON: WorkflowEditTriggerCronForm,
  APP_EVENT: WorkflowEditTriggerAppEventForm,
};

const ACTION_EDITORS: {
  [TType in WorkflowActionType]: ComponentType<
    ActionEditorProps<Extract<WorkflowAction, { type: TType }>>
  >;
} = {
  CODE: WorkflowActionCode,
  LOGIC_FUNCTION: WorkflowEditActionLogicFunction,
  MCP_TOOL: WorkflowEditActionMcpTool,
  SEND_EMAIL: WorkflowEditActionEmailBase,
  DRAFT_EMAIL: WorkflowEditActionEmailBase,
  SEND_CHAT_MESSAGE: WorkflowEditActionSendChatMessage,
  CREATE_CALENDAR_EVENT: WorkflowEditActionCreateCalendarEvent,
  CREATE_RECORD: WorkflowEditActionCreateRecord,
  UPDATE_RECORD: WorkflowEditActionUpdateRecord,
  DELETE_RECORD: WorkflowEditActionDeleteRecord,
  FIND_RECORDS: WorkflowEditActionFindRecords,
  UPSERT_RECORD: WorkflowEditActionUpsertRecord,
  PICK_RECORD: WorkflowEditActionPickRecord,
  FORM: WorkflowEditActionFormBuilder,
  HTTP_REQUEST: WorkflowEditActionHttpRequest,
  AI_AGENT: WorkflowEditActionAiAgent,
  CLASSIFY: WorkflowEditActionClassify,
  FILTER: WorkflowEditActionFilter,
  IF_ELSE: WorkflowEditActionIfElse,
  ITERATOR: WorkflowEditActionIterator,
  EMPTY: WorkflowEditActionEmpty,
  DELAY: WorkflowEditActionDelay,
  WAIT_FOR_EVENT: WorkflowEditActionWaitForEvent,
};

export const WorkflowStepDetail = ({
  stepId,
  trigger,
  steps,
  ...props
}: WorkflowStepDetailProps) => {
  const stepDefinition = getStepDefinitionOrThrow({
    stepId,
    trigger,
    steps,
  });

  if (!isDefined(stepDefinition) || !isDefined(stepDefinition.definition)) {
    return null;
  }

  if (stepDefinition.type === 'trigger') {
    const TriggerEditor = TRIGGER_EDITORS[
      stepDefinition.definition.type
    ] as ComponentType<TriggerEditorProps<WorkflowTrigger>>;

    return (
      <TriggerEditor
        key={stepId}
        trigger={stepDefinition.definition}
        triggerOptions={props}
      />
    );
  }

  const ActionEditor = ACTION_EDITORS[
    stepDefinition.definition.type
  ] as ComponentType<ActionEditorProps<WorkflowAction>>;

  return (
    <ActionEditor
      key={stepId}
      action={stepDefinition.definition}
      actionOptions={props}
      triggerType={trigger?.type}
    />
  );
};
