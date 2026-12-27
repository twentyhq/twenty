import {
  type TriggerType,
  type UniversalTriggerSettings,
} from 'twenty-shared/application';
import { type StepFilterConversionFailure } from 'twenty-shared/workflow';

import { type UniversalFlatTrigger } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-trigger.type';
import {
  type WorkflowAppEventTrigger,
  type WorkflowCronTrigger,
  type WorkflowDatabaseEventTrigger,
} from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

export type WorkflowAutomatedTrigger =
  | WorkflowCronTrigger
  | WorkflowDatabaseEventTrigger
  | WorkflowAppEventTrigger;

export type WorkflowTriggerDerivationFailureReason =
  | 'APPLICATION_MISMATCH'
  | 'INVALID_CRON_SCHEDULE'
  | 'FILTER_WITHOUT_ONE_OBJECT_AND_ACTION'
  | 'UNCONVERTIBLE_FILTER'
  | 'FILTER_CONVERSION_ERROR'
  | 'UNREADABLE_CONDITION_TREE'
  | 'INVALID_CONNECTED_ACCOUNT'
  | 'UNRESOLVED_SETTINGS';

export type WorkflowTriggerDerivationFailure = {
  reason: WorkflowTriggerDerivationFailureReason;
  stepFilterFailures?: StepFilterConversionFailure[];
};

export type WorkflowTriggerRowSettingsDerivation =
  | { type: TriggerType; universalSettings: UniversalTriggerSettings }
  | { failure: WorkflowTriggerDerivationFailure };

// A failure is an automated trigger the trigger entity cannot hold as the workflow states it
export type WorkflowTriggerDerivation = {
  universalFlatTriggers: UniversalFlatTrigger[];
  failure?: WorkflowTriggerDerivationFailure;
};
