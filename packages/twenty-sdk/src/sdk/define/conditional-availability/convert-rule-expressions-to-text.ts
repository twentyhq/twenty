import { type WithoutRuleExpressions } from '@/sdk/define/conditional-availability/without-rule-expressions.type';
import { isRuleExpression } from '@/sdk/define/validation-rules/rule-expression';

export const convertRuleExpressionsToText = <TConfig>(
  config: TConfig,
): WithoutRuleExpressions<TConfig> =>
  JSON.parse(
    JSON.stringify(config, (_key, value) =>
      isRuleExpression(value) ? value.source : value,
    ),
  );
