import { type RuleExpression } from '@/sdk/define/validation-rules/rule-expression';

export type AllowRuleExpression<TConfig> = TConfig extends object
  ? {
      [TKey in keyof TConfig]: TKey extends 'conditionalAvailability'
        ? TConfig[TKey] | RuleExpression
        : AllowRuleExpression<TConfig[TKey]>;
    }
  : TConfig;
