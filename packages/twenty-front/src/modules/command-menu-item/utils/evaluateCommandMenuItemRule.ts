import {
  type ConditionalEvaluationNode,
  evaluateConditionalEvaluationExpression,
  evaluateConditionalEvaluationNode,
} from 'twenty-shared/conditional-evaluation';
import { isNonEmptyString } from '@sniptt/guards';
import { type CommandMenuContextApi } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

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

  // A null tree beside an expression means the tree parser could not read it
  // TODO(@FelixMalfait): drop this branch with the two legacy expression columns
  if (
    !isCommandMenuItemConditionalAvailabilityEnabled ||
    (!isDefined(conditionalRule) && isNonEmptyString(conditionalExpression))
  ) {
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
