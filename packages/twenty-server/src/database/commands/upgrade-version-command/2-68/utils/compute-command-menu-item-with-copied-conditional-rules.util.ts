import {
  type ConditionalEvaluationNode,
  parseConditionalEvaluationExpression,
} from 'twenty-shared/conditional-evaluation';
import { isDefined } from 'twenty-shared/utils';

import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';

type CommandMenuItemRuleProperties = Pick<
  FlatCommandMenuItem,
  | 'conditionalAvailability'
  | 'conditionalAvailabilityExpression'
  | 'conditionalPinned'
  | 'conditionalPinnedExpression'
  | 'updatedAt'
>;

const RULE_PROPERTY_BY_EXPRESSION_PROPERTY = {
  conditionalAvailabilityExpression: 'conditionalAvailability',
  conditionalPinnedExpression: 'conditionalPinned',
} as const;

export const computeCommandMenuItemWithCopiedConditionalRules = <
  TCommandMenuItem extends CommandMenuItemRuleProperties,
>({
  flatCommandMenuItem,
  now,
}: {
  flatCommandMenuItem: TCommandMenuItem;
  now: string;
}): {
  commandMenuItemToUpdate: TCommandMenuItem | undefined;
  unreadableRuleMessages: string[];
} => {
  const copiedRules: Partial<
    Record<
      'conditionalAvailability' | 'conditionalPinned',
      ConditionalEvaluationNode
    >
  > = {};
  const unreadableRuleMessages: string[] = [];

  for (const [expressionProperty, ruleProperty] of Object.entries(
    RULE_PROPERTY_BY_EXPRESSION_PROPERTY,
  ) as [
    keyof typeof RULE_PROPERTY_BY_EXPRESSION_PROPERTY,
    'conditionalAvailability' | 'conditionalPinned',
  ][]) {
    if (isDefined(flatCommandMenuItem[ruleProperty])) {
      continue;
    }

    const parseResult = parseConditionalEvaluationExpression({
      expression: flatCommandMenuItem[expressionProperty],
      metadataName: 'commandMenuItem',
    });

    if (!parseResult.isValid) {
      unreadableRuleMessages.push(
        `${expressionProperty}: ${parseResult.errorMessage}`,
      );
      continue;
    }

    if (isDefined(parseResult.node)) {
      copiedRules[ruleProperty] = parseResult.node;
    }
  }

  return {
    commandMenuItemToUpdate:
      Object.keys(copiedRules).length > 0
        ? { ...flatCommandMenuItem, ...copiedRules, updatedAt: now }
        : undefined,
    unreadableRuleMessages,
  };
};
