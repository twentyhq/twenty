import { type TriggerSchedule } from 'twenty-shared/application';
import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import {
  type BulkRecordsAvailability,
  type GlobalAvailability,
  type SingleRecordAvailability,
} from 'twenty-shared/workflow';

import { type OutputSchema } from 'src/modules/workflow/workflow-builder/workflow-schema/types/output-schema.type';
import {
  type DatabaseEventTriggerSettings,
  type TriggerFilterSettings,
} from 'src/modules/workflow/workflow-trigger/automated-trigger/constants/automated-trigger-settings';

export enum WorkflowTriggerType {
  DATABASE_EVENT = 'DATABASE_EVENT',
  MANUAL = 'MANUAL',
  CRON = 'CRON',
  WEBHOOK = 'WEBHOOK',
  APP_EVENT = 'APP_EVENT',
}

type BaseWorkflowTriggerSettings = {
  outputSchema: OutputSchema;
};

type BaseTrigger = {
  universalIdentifier?: string;
  name: string;
  type: WorkflowTriggerType;
  settings: BaseWorkflowTriggerSettings;
  nextStepIds?: string[];
  position?: {
    x: number;
    y: number;
  };
};

export type WorkflowDatabaseEventTrigger = BaseTrigger & {
  type: WorkflowTriggerType.DATABASE_EVENT;
  settings: BaseWorkflowTriggerSettings & DatabaseEventTriggerSettings;
};

export type WorkflowManualTrigger = BaseTrigger & {
  type: WorkflowTriggerType.MANUAL;
  settings: BaseWorkflowTriggerSettings & {
    objectType?: string;
    icon?: string;
    isPinned?: boolean;
    availability?:
      | GlobalAvailability
      | SingleRecordAvailability
      | BulkRecordsAvailability;
    conditionalAvailability?: ConditionalEvaluationNode | null;
  };
};

export type WorkflowCronTrigger = BaseTrigger & {
  type: WorkflowTriggerType.CRON;
  settings: BaseWorkflowTriggerSettings & TriggerSchedule;
};

export type WorkflowWebhookTrigger = BaseTrigger & {
  type: WorkflowTriggerType.WEBHOOK;
  settings: BaseWorkflowTriggerSettings &
    (
      | {
          httpMethod: 'GET';
          authentication: 'API_KEY' | null;
        }
      | {
          httpMethod: 'POST';
          authentication: 'API_KEY' | null;
          expectedBody: object;
          expectedOutputSchema?: object;
        }
    );
};

export type WorkflowAppEventTrigger = BaseTrigger & {
  type: WorkflowTriggerType.APP_EVENT;
  settings: BaseWorkflowTriggerSettings & {
    eventUniversalIdentifier: string;
    connectedAccountId?: string;
    filter?: TriggerFilterSettings;
  };
};

export type WorkflowTrigger =
  | WorkflowDatabaseEventTrigger
  | WorkflowManualTrigger
  | WorkflowCronTrigger
  | WorkflowWebhookTrigger
  | WorkflowAppEventTrigger;
