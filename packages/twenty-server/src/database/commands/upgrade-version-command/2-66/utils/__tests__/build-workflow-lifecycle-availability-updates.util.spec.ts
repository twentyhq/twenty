import { isDefined } from 'twenty-shared/utils';

import { buildWorkflowLifecycleAvailabilityUpdates } from 'src/database/commands/upgrade-version-command/2-66/utils/build-workflow-lifecycle-availability-updates.util';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';
import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';

const NOW = '2026-11-30T12:00:00.000Z';
const ACTIVATE_WORKFLOW_UNIVERSAL_IDENTIFIER =
  STANDARD_COMMAND_MENU_ITEMS.activateWorkflow.universalIdentifier;
const DEACTIVATE_WORKFLOW_UNIVERSAL_IDENTIFIER =
  STANDARD_COMMAND_MENU_ITEMS.deactivateWorkflow.universalIdentifier;

const PREVIOUS_ACTIVATE_EXPRESSION =
  'numberOfSelectedRecords == 1 and everyDefined(selectedRecords, "currentVersion.trigger") and everyDefined(selectedRecords, "currentVersion.steps") and every(selectedRecords, "currentVersion.steps.length") and (everyEquals(selectedRecords, "currentVersion.status", "DRAFT") or includesNone(selectedRecords, "statuses", "ACTIVE")) and noneDefined(selectedRecords, "deletedAt")';
const NEXT_ACTIVATE_EXPRESSION =
  'numberOfSelectedRecords == 1 and everyDefined(selectedRecords, "currentVersion.trigger") and everyDefined(selectedRecords, "currentVersion.steps") and every(selectedRecords, "currentVersion.steps.length") and every(selectedRecords, "currentVersion.isActivatable") and noneDefined(selectedRecords, "deletedAt")';
const PREVIOUS_DEACTIVATE_EXPRESSION =
  'numberOfSelectedRecords == 1 and (everyEquals(selectedRecords, "currentVersion.status", "ACTIVE") or includesEvery(selectedRecords, "statuses", "ACTIVE")) and noneDefined(selectedRecords, "deletedAt") and noneEquals(selectedRecords, "recordPermissions.canUpdate", false)';
const NEXT_DEACTIVATE_EXPRESSION =
  'numberOfSelectedRecords == 1 and ((pageType == "RECORD_PAGE" and everyEquals(selectedRecords, "currentVersion.status", "ACTIVE")) or (pageType != "RECORD_PAGE" and includesEvery(selectedRecords, "statuses", "ACTIVE"))) and noneDefined(selectedRecords, "deletedAt") and noneEquals(selectedRecords, "recordPermissions.canUpdate", false)';

const { allFlatEntityMaps } = computeTwentyStandardApplicationAllFlatEntityMaps(
  {
    now: '2026-11-29T12:00:00.000Z',
    workspaceId: '20202020-1111-4111-8111-111111111111',
    twentyStandardApplicationId: '20202020-2222-4222-8222-222222222222',
  },
);

const buildCommandMenuItem = ({
  universalIdentifier,
  conditionalAvailabilityExpression,
}: {
  universalIdentifier: string;
  conditionalAvailabilityExpression: string;
}): FlatCommandMenuItem => {
  const commandMenuItem =
    allFlatEntityMaps.flatCommandMenuItemMaps.byUniversalIdentifier[
      universalIdentifier
    ];

  if (!isDefined(commandMenuItem)) {
    throw new Error(
      `Standard command menu item ${universalIdentifier} missing`,
    );
  }

  return { ...commandMenuItem, conditionalAvailabilityExpression };
};

const buildUpdates = (commandMenuItems: FlatCommandMenuItem[]) =>
  buildWorkflowLifecycleAvailabilityUpdates({
    flatCommandMenuItemsByUniversalIdentifier: Object.fromEntries(
      commandMenuItems.map((commandMenuItem) => [
        commandMenuItem.universalIdentifier,
        commandMenuItem,
      ]),
    ),
    now: NOW,
  });

describe('buildWorkflowLifecycleAvailabilityUpdates', () => {
  it('moves Activate and Deactivate off their previous standard expressions', () => {
    const activateWorkflow = buildCommandMenuItem({
      universalIdentifier: ACTIVATE_WORKFLOW_UNIVERSAL_IDENTIFIER,
      conditionalAvailabilityExpression: PREVIOUS_ACTIVATE_EXPRESSION,
    });
    const deactivateWorkflow = buildCommandMenuItem({
      universalIdentifier: DEACTIVATE_WORKFLOW_UNIVERSAL_IDENTIFIER,
      conditionalAvailabilityExpression: PREVIOUS_DEACTIVATE_EXPRESSION,
    });

    expect(buildUpdates([activateWorkflow, deactivateWorkflow])).toEqual([
      {
        ...activateWorkflow,
        conditionalAvailabilityExpression: NEXT_ACTIVATE_EXPRESSION,
        updatedAt: NOW,
      },
      {
        ...deactivateWorkflow,
        conditionalAvailabilityExpression: NEXT_DEACTIVATE_EXPRESSION,
        updatedAt: NOW,
      },
    ]);
  });

  it('skips items already migrated or carrying a customised expression', () => {
    expect(
      buildUpdates([
        buildCommandMenuItem({
          universalIdentifier: ACTIVATE_WORKFLOW_UNIVERSAL_IDENTIFIER,
          conditionalAvailabilityExpression: NEXT_ACTIVATE_EXPRESSION,
        }),
        buildCommandMenuItem({
          universalIdentifier: DEACTIVATE_WORKFLOW_UNIVERSAL_IDENTIFIER,
          conditionalAvailabilityExpression: 'isInSidePanel',
        }),
      ]),
    ).toEqual([]);
  });

  it('skips workspaces without the items', () => {
    expect(buildUpdates([])).toEqual([]);
  });
});
