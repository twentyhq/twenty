import isEqual from 'lodash.isequal';
import { isDefined } from 'twenty-shared/utils';

import { WORKFLOW_COMMAND_EXPRESSION_CHANGES } from 'src/database/commands/upgrade-version-command/2-77/constants/workflow-command-expression-changes.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { fromCommandMenuItemExpressionsToConditionalRules } from 'src/engine/metadata-modules/flat-command-menu-item/utils/from-command-menu-item-expressions-to-conditional-rules.util';

const getAvailabilityRule = (conditionalAvailabilityExpression: string) =>
  fromCommandMenuItemExpressionsToConditionalRules({
    conditionalAvailabilityExpression,
    conditionalPinnedExpression: null,
  }).conditionalAvailability;

export const buildWorkflowCommandExpressionUpdates = ({
  flatCommandMenuItemMaps,
  now,
}: {
  flatCommandMenuItemMaps: Pick<
    FlatEntityMaps<FlatCommandMenuItem>,
    'byUniversalIdentifier'
  >;
  now: string;
}): FlatCommandMenuItem[] =>
  WORKFLOW_COMMAND_EXPRESSION_CHANGES.flatMap(
    ({ universalIdentifier, from, to }) => {
      const commandMenuItem =
        flatCommandMenuItemMaps.byUniversalIdentifier[universalIdentifier];

      if (
        !isDefined(commandMenuItem) ||
        commandMenuItem.conditionalAvailabilityExpression !== from ||
        (isDefined(commandMenuItem.conditionalAvailability) &&
          !isEqual(
            commandMenuItem.conditionalAvailability,
            getAvailabilityRule(from),
          ))
      ) {
        return [];
      }

      return [
        {
          ...commandMenuItem,
          conditionalAvailabilityExpression: to,
          conditionalAvailability: getAvailabilityRule(to),
          updatedAt: now,
        },
      ];
    },
  );
