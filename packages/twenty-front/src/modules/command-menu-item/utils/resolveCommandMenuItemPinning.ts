import { type CommandMenuContextApi } from 'twenty-shared/types';

import { evaluateCommandMenuItemRule } from '@/command-menu-item/utils/evaluateCommandMenuItemRule';
import { type CommandMenuItemFieldsFragment } from '~/generated-metadata/graphql';

type PinnableCommandMenuItem = Pick<
  CommandMenuItemFieldsFragment,
  'isPinned' | 'conditionalPinned' | 'conditionalPinnedExpression'
>;

// Resolved once where availability is evaluated, so every consumer keeps
// reading isPinned as a plain boolean.
export const resolveCommandMenuItemPinning = <
  TCommandMenuItem extends PinnableCommandMenuItem,
>(
  commandMenuItem: TCommandMenuItem,
  commandMenuContextApi: CommandMenuContextApi,
): TCommandMenuItem => ({
  ...commandMenuItem,
  isPinned:
    commandMenuItem.isPinned &&
    evaluateCommandMenuItemRule({
      conditionalRule: commandMenuItem.conditionalPinned,
      conditionalExpression: commandMenuItem.conditionalPinnedExpression,
      commandMenuContextApi,
    }),
});
