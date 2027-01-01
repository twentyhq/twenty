import { isNonEmptyString } from '@sniptt/guards';

import { CONDITIONAL_EVALUATION_ARRAY_PROPERTY_FUNCTIONS } from '@/conditional-evaluation/common/constants/ConditionalEvaluationArrayPropertyFunctions';
import { isDefined } from '@/utils/validation/isDefined';

// The first four only run in the text parser: a rule tree gets them from the expression language
export const CONDITIONAL_EVALUATION_FUNCTIONS = {
  isDefined: (value: unknown) => isDefined(value),
  isNonEmptyString: (value: unknown) => isNonEmptyString(value),
  includes: (array: unknown, value: unknown) =>
    Array.isArray(array) && array.includes(value),
  arrayLength: (value: unknown) => (Array.isArray(value) ? value.length : 0),
  ...CONDITIONAL_EVALUATION_ARRAY_PROPERTY_FUNCTIONS,
} as const;
