import { isDefined } from 'twenty-shared/utils';

import { buildDeactivateWorkflowOnScreenVersionUpdate } from 'src/database/commands/upgrade-version-command/2-66/utils/build-deactivate-workflow-on-screen-version-update.util';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';
import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';

const NOW = '2026-11-30T12:00:00.000Z';
const DEACTIVATE_WORKFLOW_UNIVERSAL_IDENTIFIER =
  STANDARD_COMMAND_MENU_ITEMS.deactivateWorkflow.universalIdentifier;
const PREVIOUS_EXPRESSION =
  'numberOfSelectedRecords == 1 and (everyEquals(selectedRecords, "currentVersion.status", "ACTIVE") or includesEvery(selectedRecords, "statuses", "ACTIVE")) and noneDefined(selectedRecords, "deletedAt") and noneEquals(selectedRecords, "recordPermissions.canUpdate", false)';
const NEXT_EXPRESSION =
  'numberOfSelectedRecords == 1 and ((pageType == "RECORD_PAGE" and everyEquals(selectedRecords, "currentVersion.status", "ACTIVE")) or (pageType != "RECORD_PAGE" and includesEvery(selectedRecords, "statuses", "ACTIVE"))) and noneDefined(selectedRecords, "deletedAt") and noneEquals(selectedRecords, "recordPermissions.canUpdate", false)';

const { allFlatEntityMaps } = computeTwentyStandardApplicationAllFlatEntityMaps(
  {
    now: '2026-11-29T12:00:00.000Z',
    workspaceId: '20202020-1111-4111-8111-111111111111',
    twentyStandardApplicationId: '20202020-2222-4222-8222-222222222222',
  },
);

const buildDeactivateWorkflow = (
  conditionalAvailabilityExpression: string,
): FlatCommandMenuItem => {
  const deactivateWorkflow =
    allFlatEntityMaps.flatCommandMenuItemMaps.byUniversalIdentifier[
      DEACTIVATE_WORKFLOW_UNIVERSAL_IDENTIFIER
    ];

  if (!isDefined(deactivateWorkflow)) {
    throw new Error('Standard Deactivate workflow command menu item missing');
  }

  return { ...deactivateWorkflow, conditionalAvailabilityExpression };
};

const buildUpdate = (deactivateWorkflow: FlatCommandMenuItem) =>
  buildDeactivateWorkflowOnScreenVersionUpdate({
    flatCommandMenuItemsByUniversalIdentifier: {
      [DEACTIVATE_WORKFLOW_UNIVERSAL_IDENTIFIER]: deactivateWorkflow,
    },
    now: NOW,
  });

describe('buildDeactivateWorkflowOnScreenVersionUpdate', () => {
  it('offers Deactivate on the record page only for the version on screen', () => {
    const deactivateWorkflow = buildDeactivateWorkflow(PREVIOUS_EXPRESSION);

    expect(buildUpdate(deactivateWorkflow)).toEqual([
      {
        ...deactivateWorkflow,
        conditionalAvailabilityExpression: NEXT_EXPRESSION,
        updatedAt: NOW,
      },
    ]);
  });

  it('skips items already migrated or carrying a customised expression', () => {
    expect(buildUpdate(buildDeactivateWorkflow(NEXT_EXPRESSION))).toEqual([]);
    expect(buildUpdate(buildDeactivateWorkflow('isInSidePanel'))).toEqual([]);
  });

  it('skips workspaces without the item', () => {
    expect(
      buildDeactivateWorkflowOnScreenVersionUpdate({
        flatCommandMenuItemsByUniversalIdentifier: {},
        now: NOW,
      }),
    ).toEqual([]);
  });
});
