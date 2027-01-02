import { type WorkflowTrigger } from '@/workflow/types/Workflow';

export type WorkflowTriggerEditorProps<TTrigger extends WorkflowTrigger> = {
  trigger: TTrigger;
  triggerOptions:
    | { readonly: true; onTriggerUpdate?: undefined }
    | {
        readonly?: false;
        onTriggerUpdate: (trigger: TTrigger) => void;
      };
};
