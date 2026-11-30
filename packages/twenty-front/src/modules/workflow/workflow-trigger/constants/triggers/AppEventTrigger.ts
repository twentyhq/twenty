import { type WorkflowTriggerType } from '@/workflow/types/Workflow';
import { WORKFLOW_TRIGGER_DEFAULT_NAMES } from 'twenty-shared/workflow';

export const APP_EVENT_TRIGGER: {
  defaultLabel: string;
  type: WorkflowTriggerType;
  icon: string;
} = {
  defaultLabel: WORKFLOW_TRIGGER_DEFAULT_NAMES.APP_EVENT,
  type: 'APP_EVENT',
  icon: 'IconApps',
};
