import { WorkflowActionType } from 'twenty-shared/workflow';

import { WorkflowTriggerType } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

export const DATA_MODEL_OUTPUT_TYPES: string[] = [
  WorkflowTriggerType.DATABASE_EVENT,
  WorkflowTriggerType.MANUAL,
  WorkflowTriggerType.APP_EVENT,
  WorkflowActionType.CREATE_RECORD,
  WorkflowActionType.UPDATE_RECORD,
  WorkflowActionType.DELETE_RECORD,
  WorkflowActionType.UPSERT_RECORD,
  WorkflowActionType.PICK_RECORD,
  WorkflowActionType.FIND_RECORDS,
  WorkflowActionType.FORM,
  WorkflowActionType.WAIT_FOR_EVENT,
  WorkflowActionType.SEND_EMAIL,
];
