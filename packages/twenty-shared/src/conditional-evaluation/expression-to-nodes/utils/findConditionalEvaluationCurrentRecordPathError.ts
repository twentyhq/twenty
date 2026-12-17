import { type ConditionalEvaluationNode } from '@/conditional-evaluation/common/types/ConditionalEvaluationNode';
import { CONDITIONAL_EVALUATION_CURRENT_RECORD_VARIABLE_NAME } from '@/conditional-evaluation/expression-to-nodes/constants/ConditionalEvaluationCurrentRecordVariableName';
import { type ConditionalEvaluationParseResult } from '@/conditional-evaluation/expression-to-nodes/types/ConditionalEvaluationParseResult';
import { listConditionalEvaluationNodes } from '@/conditional-evaluation/validate/utils/listConditionalEvaluationNodes';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { resolveExpressionIdentifierPath } from '@/utils/expression/resolveExpressionIdentifierPath';
import { isDefined } from '@/utils/validation/isDefined';

export const findConditionalEvaluationCurrentRecordPathError = ({
  node,
  fields,
}: {
  node: ConditionalEvaluationNode;
  fields: ExpressionFieldDescriptor[];
}): ConditionalEvaluationParseResult | undefined => {
  for (const currentNode of listConditionalEvaluationNodes({ node })) {
    if (currentNode.type !== 'VARIABLE') {
      continue;
    }

    const [variableName, ...fieldPath] = currentNode.path.split('.');

    if (
      variableName !== CONDITIONAL_EVALUATION_CURRENT_RECORD_VARIABLE_NAME ||
      fieldPath.length === 0
    ) {
      continue;
    }

    const resolution = resolveExpressionIdentifierPath({
      path: fieldPath.join('.'),
      fields,
    });

    if (!resolution.isResolved) {
      const { errorMessage, errorCode, errorParams } = resolution;

      return { isValid: false, errorMessage, errorCode, errorParams };
    }

    if (isDefined(resolution.toManyRelationName)) {
      return {
        isValid: false,
        errorMessage: `"${resolution.toManyRelationName}" is not a to-one relation`,
        errorCode: 'NOT_A_TO_ONE_RELATION',
        errorParams: { fieldName: resolution.toManyRelationName },
      };
    }
  }

  return undefined;
};
