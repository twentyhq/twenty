import { expressionNullPlaceholders } from '@/utils/expression/expressionValueRegistry';
import { isDefined } from '@/utils/validation/isDefined';

export const isExpressionValueDefined = (
  value: unknown,
): value is NonNullable<unknown> =>
  isDefined(value) &&
  !(typeof value === 'object' && expressionNullPlaceholders.has(value));
