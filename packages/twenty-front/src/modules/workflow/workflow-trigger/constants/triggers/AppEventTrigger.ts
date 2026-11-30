import { type WorkflowTriggerType } from '@/workflow/types/Workflow';

export const APP_EVENT_TRIGGER: {
  defaultLabel: string;
  type: WorkflowTriggerType;
  icon: string;
} = {
  defaultLabel: 'App event',
  type: 'APP_EVENT',
  icon: 'IconApps',
};
