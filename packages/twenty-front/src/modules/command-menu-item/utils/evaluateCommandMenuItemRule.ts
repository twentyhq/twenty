import {
  type ConditionalEvaluationNode,
  evaluateConditionalEvaluationExpression,
  evaluateConditionalEvaluationNode,
} from 'twenty-shared/conditional-evaluation';
import { type CommandMenuContextApi } from 'twenty-shared/types';

import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const evaluateCommandMenuItemRule = ({
  conditionalRule,
  conditionalExpression,
  commandMenuContextApi,
}: {
  conditionalRule: ConditionalEvaluationNode | null | undefined;
  conditionalExpression: string | null | undefined;
  commandMenuContextApi: CommandMenuContextApi;
}): boolean => {
  const isCommandMenuItemConditionalAvailabilityEnabled =
    commandMenuContextApi.featureFlags[
      FeatureFlagKey.IS_COMMAND_MENU_ITEM_CONDITIONAL_AVAILABILITY_ENABLED
    ] ?? false;

  // TODO(@FelixMalfait): drop this branch with the two legacy expression columns
  if (!isCommandMenuItemConditionalAvailabilityEnabled) {
    return evaluateConditionalEvaluationExpression(
      conditionalExpression,
      commandMenuContextApi,
    );
  }

  return evaluateConditionalEvaluationNode({
    node: conditionalRule,
    context: commandMenuContextApi,
  });
};
