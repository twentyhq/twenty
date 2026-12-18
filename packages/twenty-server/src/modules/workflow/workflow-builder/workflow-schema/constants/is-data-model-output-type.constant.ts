import { WorkflowActionType } from 'twenty-shared/workflow';

import { WorkflowTriggerType } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

export const IS_DATA_MODEL_OUTPUT_TYPE: Record<
  WorkflowTriggerType | WorkflowActionType,
  boolean
> = {
  [WorkflowTriggerType.APP_EVENT]: true,
  [WorkflowTriggerType.CRON]: false,
  [WorkflowTriggerType.DATABASE_EVENT]: true,
  [WorkflowTriggerType.MANUAL]: true,
  [WorkflowTriggerType.WEBHOOK]: false,
  [WorkflowActionType.AI_AGENT]: false,
  [WorkflowActionType.CLASSIFY]: false,
  [WorkflowActionType.CODE]: false,
  [WorkflowActionType.CREATE_CALENDAR_EVENT]: false,
  [WorkflowActionType.CREATE_RECORD]: true,
  [WorkflowActionType.DELAY]: false,
  [WorkflowActionType.DELETE_RECORD]: true,
  [WorkflowActionType.DRAFT_EMAIL]: false,
  [WorkflowActionType.EMPTY]: false,
  [WorkflowActionType.FILTER]: false,
  [WorkflowActionType.FIND_RECORDS]: true,
  [WorkflowActionType.FORM]: true,
  [WorkflowActionType.HTTP_REQUEST]: false,
  [WorkflowActionType.IF_ELSE]: false,
  [WorkflowActionType.ITERATOR]: false,
  [WorkflowActionType.LOGIC_FUNCTION]: false,
  [WorkflowActionType.MCP_TOOL]: false,
  [WorkflowActionType.PICK_RECORD]: true,
  [WorkflowActionType.SEND_CHAT_MESSAGE]: false,
  [WorkflowActionType.SEND_EMAIL]: false,
  [WorkflowActionType.UPDATE_RECORD]: true,
  [WorkflowActionType.UPSERT_RECORD]: true,
  [WorkflowActionType.WAIT_FOR_EVENT]: true,
};
