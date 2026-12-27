import { type StepFilterConversionFailure } from 'twenty-shared/workflow';

import { type UniversalFlatTrigger } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-trigger.type';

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

// A failure is an automated trigger the trigger entity cannot hold as the workflow states it: it gets no row
export type WorkflowTriggerDerivation = {
  universalFlatTriggers: UniversalFlatTrigger[];
  failure?: WorkflowTriggerDerivationFailure;
};
