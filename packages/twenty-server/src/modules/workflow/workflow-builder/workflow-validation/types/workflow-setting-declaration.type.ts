import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export type WorkflowSettingKind =
  | 'OBJECT_REFERENCE'
  | 'RECORD_DATA'
  | 'FIELD_REFERENCE'
  | 'RECORD_FILTER';

export type WorkflowStepInputKey<TStep extends WorkflowAction> = TStep extends {
  settings: { input: infer TInput };
}
  ? Extract<keyof TInput, string>
  : never;

export type WorkflowSettingDeclaration<
  TStep extends WorkflowAction = WorkflowAction,
> = {
  inputKey: WorkflowStepInputKey<TStep>;
  isRequired?: true;
} & (
  | { kind: 'OBJECT_REFERENCE' }
  | {
      kind: Exclude<WorkflowSettingKind, 'OBJECT_REFERENCE'>;
      objectInputKey: WorkflowStepInputKey<TStep>;
    }
);
