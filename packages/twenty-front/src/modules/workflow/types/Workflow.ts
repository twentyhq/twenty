import {
  type workflowCronTriggerSchema,
  type workflowDatabaseEventTriggerSchema,
  type recordSortSchema,
  type workflowManualTriggerSchema,
  type workflowRunSchema,
  type workflowRunStateSchema,
  type workflowRunStatusSchema,
  type workflowRunStepStatusSchema,
  type workflowTriggerSchema,
  type workflowWebhookTriggerSchema,
  type workflowAppEventTriggerSchema,
  type WorkflowAction,
} from 'twenty-shared/workflow';
import { type z } from 'zod';

export type {
  WorkflowAction,
  WorkflowAiAgentAction,
  WorkflowClassifyAction,
  WorkflowCodeAction,
  WorkflowCreateCalendarEventAction,
  WorkflowCreateRecordAction,
  WorkflowDelayAction,
  WorkflowDeleteRecordAction,
  WorkflowDraftEmailAction,
  WorkflowEmptyAction,
  WorkflowFilterAction,
  WorkflowFindRecordsAction,
  WorkflowFormAction,
  WorkflowHttpRequestAction,
  WorkflowIfElseAction,
  WorkflowIteratorAction,
  WorkflowLogicFunctionAction,
  WorkflowMcpToolAction,
  WorkflowPickRecordAction,
  WorkflowSendChatMessageAction,
  WorkflowSendEmailAction,
  WorkflowUpdateRecordAction,
  WorkflowUpsertRecordAction,
  WorkflowWaitForEventAction,
} from 'twenty-shared/workflow';

export type WorkflowRecordSort = z.infer<typeof recordSortSchema>;

export type WorkflowActionType = WorkflowAction['type'];
export type WorkflowStep = WorkflowAction;

export type WorkflowDatabaseEventTrigger = z.infer<
  typeof workflowDatabaseEventTriggerSchema
>;
export type WorkflowManualTrigger = z.infer<typeof workflowManualTriggerSchema>;
export type WorkflowCronTrigger = z.infer<typeof workflowCronTriggerSchema>;
export type WorkflowWebhookTrigger = z.infer<
  typeof workflowWebhookTriggerSchema
>;
export type WorkflowAppEventTrigger = z.infer<
  typeof workflowAppEventTriggerSchema
>;

export type WorkflowManualTriggerSettings = WorkflowManualTrigger['settings'];
export type WorkflowTrigger = z.infer<typeof workflowTriggerSchema>;
export type WorkflowTriggerType = WorkflowTrigger['type'];

export type WorkflowStatus = 'DRAFT' | 'ACTIVE' | 'DEACTIVATED';
export type WorkflowVersionStatus =
  | 'DRAFT'
  | 'ACTIVE'
  | 'DEACTIVATED'
  | 'ARCHIVED';

export type WorkflowVersion = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  workflowId: string;
  trigger: WorkflowTrigger | null;
  steps: Array<WorkflowStep> | null;
  status: WorkflowVersionStatus;
  __typename: 'WorkflowVersion';
};

export type WorkflowRunStatus = z.infer<typeof workflowRunStatusSchema>;

export type WorkflowRun = z.infer<typeof workflowRunSchema>;

export type WorkflowRunState = z.infer<typeof workflowRunStateSchema>;

export type WorkflowRunStepStatus = z.infer<typeof workflowRunStepStatusSchema>;

export type WorkflowRunFlow = WorkflowRunState['flow'];

export type Workflow = {
  __typename: 'Workflow';
  id: string;
  name: string;
  versions: Array<
    Pick<WorkflowVersion, 'id' | 'status' | 'name' | 'createdAt'>
  >;
  lastPublishedVersionId: string | null;
  statuses: Array<WorkflowStatus> | null;
};

export type WorkflowWithCurrentVersion = Workflow & {
  currentVersion: WorkflowVersion;
};
