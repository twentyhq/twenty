import { isRuleExpression } from '@/sdk/define/validation-rules/rule-expression';

export const convertRuleExpressionsToText = <TConfig>(
  config: TConfig,
): TConfig =>
  JSON.parse(
    JSON.stringify(config, (_key, value) =>
      isRuleExpression(value) ? value.source : value,
    ),
  );
