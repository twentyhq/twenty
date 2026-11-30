import { isDefined } from 'twenty-shared/utils';

import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';

const PREVIOUS_DEACTIVATE_WORKFLOW_EXPRESSION =
  'numberOfSelectedRecords == 1 and (everyEquals(selectedRecords, "currentVersion.status", "ACTIVE") or includesEvery(selectedRecords, "statuses", "ACTIVE")) and noneDefined(selectedRecords, "deletedAt") and noneEquals(selectedRecords, "recordPermissions.canUpdate", false)';

const NEXT_DEACTIVATE_WORKFLOW_EXPRESSION =
  'numberOfSelectedRecords == 1 and ((pageType == "RECORD_PAGE" and everyEquals(selectedRecords, "currentVersion.status", "ACTIVE")) or (pageType != "RECORD_PAGE" and includesEvery(selectedRecords, "statuses", "ACTIVE"))) and noneDefined(selectedRecords, "deletedAt") and noneEquals(selectedRecords, "recordPermissions.canUpdate", false)';

export const buildDeactivateWorkflowOnScreenVersionUpdate = ({
  flatCommandMenuItemsByUniversalIdentifier,
  now,
}: {
  flatCommandMenuItemsByUniversalIdentifier: Record<
    string,
    FlatCommandMenuItem | undefined
  >;
  now: string;
}): FlatCommandMenuItem[] => {
  const deactivateWorkflow =
    flatCommandMenuItemsByUniversalIdentifier[
      STANDARD_COMMAND_MENU_ITEMS.deactivateWorkflow.universalIdentifier
    ];

  if (
    !isDefined(deactivateWorkflow) ||
    deactivateWorkflow.conditionalAvailabilityExpression !==
      PREVIOUS_DEACTIVATE_WORKFLOW_EXPRESSION
  ) {
    return [];
  }

  return [
    {
      ...deactivateWorkflow,
      conditionalAvailabilityExpression: NEXT_DEACTIVATE_WORKFLOW_EXPRESSION,
      updatedAt: now,
    },
  ];
};
