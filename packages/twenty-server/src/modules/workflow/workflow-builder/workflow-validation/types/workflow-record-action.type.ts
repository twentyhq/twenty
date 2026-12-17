import {
  type WorkflowCreateRecordAction,
  type WorkflowDeleteRecordAction,
  type WorkflowFindRecordsAction,
  type WorkflowPickRecordAction,
  type WorkflowUpdateRecordAction,
  type WorkflowUpsertRecordAction,
} from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export type WorkflowRecordWriteAction =
  | WorkflowCreateRecordAction
  | WorkflowUpdateRecordAction
  | WorkflowUpsertRecordAction;

export type WorkflowRecordAction =
  | WorkflowRecordWriteAction
  | WorkflowDeleteRecordAction
  | WorkflowFindRecordsAction
  | WorkflowPickRecordAction;
