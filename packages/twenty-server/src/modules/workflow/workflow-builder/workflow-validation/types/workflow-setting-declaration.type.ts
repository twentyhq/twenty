import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export type WorkflowSettingKind = 'OBJECT_REFERENCE';

export type WorkflowStepInputKey<TStep extends WorkflowAction> = TStep extends {
  settings: { input: infer TInput };
}
  ? Extract<keyof TInput, string>
  : never;

export type WorkflowSettingDeclaration<
  TStep extends WorkflowAction = WorkflowAction,
> = {
  kind: WorkflowSettingKind;
  inputKey: WorkflowStepInputKey<TStep>;
};
