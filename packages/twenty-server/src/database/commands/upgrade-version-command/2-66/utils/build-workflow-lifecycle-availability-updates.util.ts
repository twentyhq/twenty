import { isDefined } from 'twenty-shared/utils';

import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';

const WORKFLOW_LIFECYCLE_AVAILABILITY_SWAPS = [
  {
    universalIdentifier:
      STANDARD_COMMAND_MENU_ITEMS.activateWorkflow.universalIdentifier,
    previousExpression:
      'numberOfSelectedRecords == 1 and everyDefined(selectedRecords, "currentVersion.trigger") and everyDefined(selectedRecords, "currentVersion.steps") and every(selectedRecords, "currentVersion.steps.length") and (everyEquals(selectedRecords, "currentVersion.status", "DRAFT") or includesNone(selectedRecords, "statuses", "ACTIVE")) and noneDefined(selectedRecords, "deletedAt")',
    nextExpression:
      'numberOfSelectedRecords == 1 and everyDefined(selectedRecords, "currentVersion.trigger") and everyDefined(selectedRecords, "currentVersion.steps") and every(selectedRecords, "currentVersion.steps.length") and every(selectedRecords, "currentVersion.isActivatable") and noneDefined(selectedRecords, "deletedAt")',
  },
  {
    universalIdentifier:
      STANDARD_COMMAND_MENU_ITEMS.deactivateWorkflow.universalIdentifier,
    previousExpression:
      'numberOfSelectedRecords == 1 and (everyEquals(selectedRecords, "currentVersion.status", "ACTIVE") or includesEvery(selectedRecords, "statuses", "ACTIVE")) and noneDefined(selectedRecords, "deletedAt") and noneEquals(selectedRecords, "recordPermissions.canUpdate", false)',
    nextExpression:
      'numberOfSelectedRecords == 1 and ((pageType == "RECORD_PAGE" and everyEquals(selectedRecords, "currentVersion.status", "ACTIVE")) or (pageType != "RECORD_PAGE" and includesEvery(selectedRecords, "statuses", "ACTIVE"))) and noneDefined(selectedRecords, "deletedAt") and noneEquals(selectedRecords, "recordPermissions.canUpdate", false)',
  },
];

export const buildWorkflowLifecycleAvailabilityUpdates = ({
  flatCommandMenuItemsByUniversalIdentifier,
  now,
}: {
  flatCommandMenuItemsByUniversalIdentifier: Record<
    string,
    FlatCommandMenuItem | undefined
  >;
  now: string;
}): FlatCommandMenuItem[] =>
  WORKFLOW_LIFECYCLE_AVAILABILITY_SWAPS.flatMap(
    ({ universalIdentifier, previousExpression, nextExpression }) => {
      const commandMenuItem =
        flatCommandMenuItemsByUniversalIdentifier[universalIdentifier];

      if (
        !isDefined(commandMenuItem) ||
        commandMenuItem.conditionalAvailabilityExpression !== previousExpression
      ) {
        return [];
      }

      return [
        {
          ...commandMenuItem,
          conditionalAvailabilityExpression: nextExpression,
          updatedAt: now,
        },
      ];
    },
  );
