import { type RuleExpression } from '@/sdk/define/validation-rules/rule-expression';

export type WithTextConditionalAvailability<TConfig> = TConfig extends object
  ? {
      [TKey in keyof TConfig]: TKey extends 'conditionalAvailability'
        ? string | RuleExpression
        : WithTextConditionalAvailability<TConfig[TKey]>;
    }
  : TConfig;
