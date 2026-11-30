export type SettingsExpressionDraftKind =
  | 'validationRule'
  | 'formula'
  | 'formulaCurrencyCode'
  | 'agentTriggerCondition';

export type SettingsExpressionDraft = {
  kind: SettingsExpressionDraftKind;
  expression: string;
};
