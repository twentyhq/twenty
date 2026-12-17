import { type WorkflowManualTrigger } from '@/workflow/types/Workflow';

export type WorkflowManualTriggerOptions =
  | {
      readonly: true;
      onTriggerUpdate?: undefined;
    }
  | {
      readonly?: false;
      onTriggerUpdate: (trigger: WorkflowManualTrigger) => void;
    };
