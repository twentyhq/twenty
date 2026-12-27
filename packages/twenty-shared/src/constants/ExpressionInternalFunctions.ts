import { isString } from '@sniptt/guards';

import { areExpressionValuesLooselyEqual } from '@/utils/expression/areExpressionValuesLooselyEqual';
import { readExpressionVariablePath } from '@/utils/expression/internal/readExpressionVariablePath';
import { isExpressionJsonIncludingText } from '@/utils/expression/isExpressionJsonIncludingText';

// How workflow filters compare and read, for the conditions converted from them: only a trigger condition compiles these
export const EXPRESSION_INTERNAL_FUNCTIONS = {
  jsonIncludes: {
    minimumArgumentCount: 2,
    maximumArgumentCount: 2,
    evaluate: isExpressionJsonIncludingText,
  },
  looseEquals: {
    minimumArgumentCount: 2,
    maximumArgumentCount: 2,
    evaluate: areExpressionValuesLooselyEqual,
  },
  readPath: {
    minimumArgumentCount: 2,
    maximumArgumentCount: Infinity,
    evaluate: (value: unknown, ...segments: unknown[]) =>
      readExpressionVariablePath({
        value,
        segments: segments.filter(isString),
      }),
  },
} as const;
