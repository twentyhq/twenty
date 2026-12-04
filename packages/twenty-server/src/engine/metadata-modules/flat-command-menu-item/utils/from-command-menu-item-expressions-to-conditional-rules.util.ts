import {
  type ConditionalEvaluationNode,
  parseConditionalEvaluationExpression,
} from 'twenty-shared/conditional-evaluation';

// Like widgets, an unreadable legacy expression keeps its text and gets no tree
const parseCommandMenuItemExpression = (
  expression: string | null | undefined,
): ConditionalEvaluationNode | null => {
  const parseResult = parseConditionalEvaluationExpression({
    expression,
    metadataName: 'commandMenuItem',
  });

  return parseResult.isValid ? parseResult.node : null;
};

// TODO(@FelixMalfait): remove with the two legacy expression columns, once every edge sends trees
export const fromCommandMenuItemExpressionsToConditionalRules = ({
  conditionalAvailabilityExpression,
  conditionalPinnedExpression,
}: {
  conditionalAvailabilityExpression: string | null | undefined;
  conditionalPinnedExpression: string | null | undefined;
}): {
  conditionalAvailability: ConditionalEvaluationNode | null;
  conditionalPinned: ConditionalEvaluationNode | null;
} => ({
  conditionalAvailability: parseCommandMenuItemExpression(
    conditionalAvailabilityExpression,
  ),
  conditionalPinned: parseCommandMenuItemExpression(
    conditionalPinnedExpression,
  ),
});
