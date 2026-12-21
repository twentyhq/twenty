import {
  type ConditionalEvaluationNode,
  evaluateConditionalEvaluationExpression,
  evaluateConditionalEvaluationNode,
} from 'twenty-shared/conditional-evaluation';
import { isNonEmptyString } from '@sniptt/guards';
import {
  type CommandMenuContextApi,
  type ExpressionFieldDescriptor,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const evaluateCommandMenuItemRule = ({
  conditionalRule,
  conditionalExpression,
  commandMenuContextApi,
  fields,
}: {
  conditionalRule: ConditionalEvaluationNode | null | undefined;
  conditionalExpression: string | null | undefined;
  commandMenuContextApi: CommandMenuContextApi;
  fields?: ExpressionFieldDescriptor[];
}): boolean => {
  const isCommandMenuItemConditionalAvailabilityEnabled =
    commandMenuContextApi.featureFlags[
      FeatureFlagKey.IS_COMMAND_MENU_ITEM_CONDITIONAL_AVAILABILITY_ENABLED
    ] ?? false;

  // TODO(@FelixMalfait): drop with the legacy expression columns; a null tree beside an expression is one the parser could not read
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
    fields,
  });
};
