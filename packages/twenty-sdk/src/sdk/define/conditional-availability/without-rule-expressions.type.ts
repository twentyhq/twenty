import { type RuleExpression } from '@/sdk/define/validation-rules/rule-expression';

export type WithoutRuleExpressions<TConfig> = TConfig extends (
  ...args: never[]
) => unknown
  ? TConfig
  : TConfig extends object
    ? {
        [TKey in keyof TConfig]: TKey extends 'conditionalAvailability'
          ? Exclude<TConfig[TKey], RuleExpression>
          : WithoutRuleExpressions<TConfig[TKey]>;
      }
    : TConfig;
