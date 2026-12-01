import { isDefined } from 'twenty-shared/utils';

import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';

const FORMER_LABEL = 'Deactivate Workflow';
const FORMER_SHORT_LABEL = 'Deactivate';
const FORMER_EXPRESSION =
  'numberOfSelectedRecords == 1 and (everyEquals(selectedRecords, "currentVersion.status", "ACTIVE") or includesEvery(selectedRecords, "statuses", "ACTIVE")) and noneDefined(selectedRecords, "deletedAt") and noneEquals(selectedRecords, "recordPermissions.canUpdate", false)';

const CURRENT_LABEL = 'Deactivate Version';
const CURRENT_EXPRESSION =
  'numberOfSelectedRecords == 1 and everyEquals(selectedRecords, "currentVersion.status", "ACTIVE") and noneDefined(selectedRecords, "deletedAt") and noneEquals(selectedRecords, "recordPermissions.canUpdate", false)';

export const buildDeactivateVersionCommandUpdate = ({
  flatCommandMenuItemByUniversalIdentifier,
  now,
}: {
  flatCommandMenuItemByUniversalIdentifier: Record<
    string,
    FlatCommandMenuItem | undefined
  >;
  now: string;
}): FlatCommandMenuItem[] => {
  const deactivateWorkflow =
    flatCommandMenuItemByUniversalIdentifier[
      STANDARD_COMMAND_MENU_ITEMS.deactivateWorkflow.universalIdentifier
    ];

  if (!isDefined(deactivateWorkflow)) {
    return [];
  }

  const shouldUpdateLabel = deactivateWorkflow.label === FORMER_LABEL;
  const shouldUpdateShortLabel =
    deactivateWorkflow.shortLabel === FORMER_SHORT_LABEL;
  const shouldUpdateExpression =
    deactivateWorkflow.conditionalAvailabilityExpression === FORMER_EXPRESSION;

  if (
    !shouldUpdateLabel &&
    !shouldUpdateShortLabel &&
    !shouldUpdateExpression
  ) {
    return [];
  }

  return [
    {
      ...deactivateWorkflow,
      label: shouldUpdateLabel ? CURRENT_LABEL : deactivateWorkflow.label,
      shortLabel: shouldUpdateShortLabel
        ? CURRENT_LABEL
        : deactivateWorkflow.shortLabel,
      conditionalAvailabilityExpression: shouldUpdateExpression
        ? CURRENT_EXPRESSION
        : deactivateWorkflow.conditionalAvailabilityExpression,
      updatedAt: now,
    },
  ];
};
