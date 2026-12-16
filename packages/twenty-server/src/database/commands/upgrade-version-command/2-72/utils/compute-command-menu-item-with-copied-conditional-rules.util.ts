import isEqual from 'lodash.isequal';
import {
  type ConditionalEvaluationNode,
  parseConditionalEvaluationExpression,
} from 'twenty-shared/conditional-evaluation';

import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';

type CommandMenuItemRuleProperties = Pick<
  FlatCommandMenuItem,
  | 'conditionalAvailability'
  | 'conditionalAvailabilityExpression'
  | 'conditionalPinned'
  | 'conditionalPinnedExpression'
  | 'updatedAt'
>;

const EXPRESSION_AND_RULE_PROPERTIES = [
  ['conditionalAvailabilityExpression', 'conditionalAvailability'],
  ['conditionalPinnedExpression', 'conditionalPinned'],
] as const;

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
      ConditionalEvaluationNode | null
    >
  > = {};
  const unreadableRuleMessages: string[] = [];

  // Rebuilds trees that the previous release left stale while it still served, so a re-run after the rollout repairs them
  for (const [expressionProperty, ruleProperty] of EXPRESSION_AND_RULE_PROPERTIES) {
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

    const rule = parseResult.node ?? null;

    if (!isEqual(flatCommandMenuItem[ruleProperty], rule)) {
      copiedRules[ruleProperty] = rule;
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
