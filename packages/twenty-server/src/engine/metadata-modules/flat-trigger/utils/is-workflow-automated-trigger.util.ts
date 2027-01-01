import { type WorkflowAutomatedTrigger } from 'src/engine/metadata-modules/flat-trigger/types/workflow-trigger-derivation.type';
import {
  type WorkflowTrigger,
  WorkflowTriggerType,
} from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

export const isWorkflowAutomatedTrigger = (
  trigger: WorkflowTrigger,
): trigger is WorkflowAutomatedTrigger =>
  trigger.type === WorkflowTriggerType.CRON ||
  trigger.type === WorkflowTriggerType.DATABASE_EVENT ||
  trigger.type === WorkflowTriggerType.APP_EVENT;
