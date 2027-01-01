import {
  type ConditionalEvaluationMetadataName,
  type ConditionalEvaluationNode,
  parseConditionalEvaluationExpression,
} from 'twenty-shared/conditional-evaluation';
import { type ExpressionFieldDescriptor } from 'twenty-shared/types';

import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';

export const fromConditionalAvailabilityExpressionToNodeOrThrow = ({
  expression,
  metadataName,
  fields,
  entityLabel,
}: {
  expression: string | undefined;
  metadataName: ConditionalEvaluationMetadataName;
  fields: ExpressionFieldDescriptor[] | undefined;
  entityLabel: string;
}): ConditionalEvaluationNode | null => {
  const parseResult = parseConditionalEvaluationExpression({
    expression,
    metadataName,
    fields,
  });

  if (!parseResult.isValid) {
    throw new ApplicationException(
      `${metadataName} "${entityLabel}" has an invalid visibility rule: ${parseResult.errorMessage}`,
      ApplicationExceptionCode.INVALID_INPUT,
    );
  }

  return parseResult.node;
};
