import { isString } from '@sniptt/guards';

import { CustomError } from '@/utils/errors/CustomError';
import { areExpressionValuesLooselyEqual } from '@/utils/expression/areExpressionValuesLooselyEqual';
import { readExpressionVariablePathOrThrow } from '@/utils/expression/internal/readExpressionVariablePathOrThrow';
import { isExpressionJsonIncludingText } from '@/utils/expression/isExpressionJsonIncludingText';

export const EXPRESSION_INTERNAL_FUNCTIONS = {
  jsonIncludes: {
    minimumArgumentCount: 2,
    maximumArgumentCount: 2,
    evaluate: (value: unknown, text: unknown) =>
      isExpressionJsonIncludingText({ value, text }),
  },
  looseEquals: {
    minimumArgumentCount: 2,
    maximumArgumentCount: 2,
    evaluate: (left: unknown, right: unknown) =>
      areExpressionValuesLooselyEqual({ left, right }),
  },
  readPath: {
    minimumArgumentCount: 2,
    maximumArgumentCount: Infinity,
    evaluate: (value: unknown, ...segments: unknown[]) => {
      if (!segments.every(isString)) {
        throw new CustomError(
          'readPath takes the keys of its path as texts',
          'INVALID_PATH_SEGMENT',
        );
      }

      return readExpressionVariablePathOrThrow({ value, segments });
    },
  },
} as const;
