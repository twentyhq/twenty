import { type WorkflowAction } from '@/workflow/types/Workflow';

export type WorkflowActionEditorProps<TAction extends WorkflowAction> = {
  action: TAction;
  actionOptions:
    | { readonly: true; onActionUpdate?: undefined }
    | {
        readonly?: false;
        onActionUpdate: (action: TAction) => void;
      };
};
