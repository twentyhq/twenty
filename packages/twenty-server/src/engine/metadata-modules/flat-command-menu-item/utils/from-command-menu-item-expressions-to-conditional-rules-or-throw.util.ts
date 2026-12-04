import {
  type ConditionalEvaluationNode,
  parseConditionalEvaluationExpression,
} from 'twenty-shared/conditional-evaluation';

import {
  CommandMenuItemException,
  CommandMenuItemExceptionCode,
} from 'src/engine/metadata-modules/command-menu-item/command-menu-item.exception';

const parseCommandMenuItemExpressionOrThrow = (
  expression: string | null | undefined,
): ConditionalEvaluationNode | null => {
  const parseResult = parseConditionalEvaluationExpression({
    expression,
    metadataName: 'commandMenuItem',
  });

  if (!parseResult.isValid) {
    throw new CommandMenuItemException(
      `Invalid command menu item rule "${expression}": ${parseResult.errorMessage}`,
      CommandMenuItemExceptionCode.INVALID_COMMAND_MENU_ITEM_INPUT,
    );
  }

  return parseResult.node;
};

// TODO: remove with the two legacy expression columns, once every edge sends trees
export const fromCommandMenuItemExpressionsToConditionalRulesOrThrow = ({
  conditionalAvailabilityExpression,
  conditionalPinnedExpression,
}: {
  conditionalAvailabilityExpression: string | null | undefined;
  conditionalPinnedExpression: string | null | undefined;
}): {
  conditionalAvailability: ConditionalEvaluationNode | null;
  conditionalPinned: ConditionalEvaluationNode | null;
} => ({
  conditionalAvailability: parseCommandMenuItemExpressionOrThrow(
    conditionalAvailabilityExpression,
  ),
  conditionalPinned: parseCommandMenuItemExpressionOrThrow(
    conditionalPinnedExpression,
  ),
});
