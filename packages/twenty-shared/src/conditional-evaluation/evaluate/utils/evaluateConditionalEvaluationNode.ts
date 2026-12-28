import { CONDITIONAL_EVALUATION_ARRAY_PROPERTY_FUNCTIONS } from '@/conditional-evaluation/common/constants/ConditionalEvaluationArrayPropertyFunctions';
import { type ConditionalEvaluationNode } from '@/conditional-evaluation/common/types/ConditionalEvaluationNode';
import { listConditionalEvaluationNodes } from '@/conditional-evaluation/validate/utils/listConditionalEvaluationNodes';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { createExpressionNodeEvaluator } from '@/utils/expression/createExpressionNodeEvaluator';
import { isDefined } from '@/utils/validation/isDefined';

// A rule has no record of its own: every name it reads is a variable of the context
const listVariableRootNames = (node: ConditionalEvaluationNode): string[] => {
  const paths = listConditionalEvaluationNodes({ node }).map((currentNode) => {
    switch (currentNode.type) {
      case 'VARIABLE':
        return currentNode.path;
      case 'FIELD':
        return currentNode.record;
      default:
        return undefined;
    }
  });

  return [
    ...new Set(paths.filter(isDefined).map((path) => path.split('.')[0] ?? '')),
  ];
};

export const evaluateConditionalEvaluationNode = ({
  node,
  context,
  fields = [],
}: {
  node: ConditionalEvaluationNode | null | undefined;
  context: Record<string, unknown>;
  fields?: ExpressionFieldDescriptor[];
}): boolean => {
  if (!isDefined(node)) {
    return true;
  }

  try {
    const evaluation = createExpressionNodeEvaluator({
      node,
      fields,
      variableRootNames: listVariableRootNames(node),
      extraFunctions: CONDITIONAL_EVALUATION_ARRAY_PROPERTY_FUNCTIONS,
    })({ now: new Date().toISOString(), variables: context });

    return evaluation.status === 'evaluated' && evaluation.value === true;
  } catch {
    return false;
  }
};
