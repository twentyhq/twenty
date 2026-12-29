import { isDefined } from 'twenty-shared/utils';

import { WORKFLOW_COMMAND_EXPRESSION_CHANGES } from 'src/database/commands/upgrade-version-command/2-77/constants/workflow-command-expression-changes.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';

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

      return isDefined(commandMenuItem) &&
        commandMenuItem.conditionalAvailabilityExpression === from
        ? [
            {
              ...commandMenuItem,
              conditionalAvailabilityExpression: to,
              updatedAt: now,
            },
          ]
        : [];
    },
  );
