import {
  type ConditionalEvaluationNode,
  parseConditionalEvaluationExpression,
} from 'twenty-shared/conditional-evaluation';

// Not rejected, as for widgets: re-syncing an app must not fail on a rule written for an older parser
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
