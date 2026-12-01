import { isDefined } from 'twenty-shared/utils';

import { buildDeactivateVersionCommandUpdate } from 'src/database/commands/upgrade-version-command/2-66/utils/build-deactivate-version-command-update.util';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';
import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';

const NOW = '2026-12-01T12:00:00.000Z';
const DEACTIVATE_WORKFLOW_UNIVERSAL_IDENTIFIER =
  STANDARD_COMMAND_MENU_ITEMS.deactivateWorkflow.universalIdentifier;
const FORMER_EXPRESSION =
  'numberOfSelectedRecords == 1 and (everyEquals(selectedRecords, "currentVersion.status", "ACTIVE") or includesEvery(selectedRecords, "statuses", "ACTIVE")) and noneDefined(selectedRecords, "deletedAt") and noneEquals(selectedRecords, "recordPermissions.canUpdate", false)';
const CURRENT_EXPRESSION =
  'numberOfSelectedRecords == 1 and everyEquals(selectedRecords, "currentVersion.status", "ACTIVE") and noneDefined(selectedRecords, "deletedAt") and noneEquals(selectedRecords, "recordPermissions.canUpdate", false)';

const { allFlatEntityMaps } = computeTwentyStandardApplicationAllFlatEntityMaps(
  {
    now: '2026-11-30T12:00:00.000Z',
    workspaceId: '20202020-1111-4111-8111-111111111111',
    twentyStandardApplicationId: '20202020-2222-4222-8222-222222222222',
  },
);

const buildDeactivateWorkflow = ({
  label,
  shortLabel,
  conditionalAvailabilityExpression,
}: {
  label: string;
  shortLabel: string;
  conditionalAvailabilityExpression: string;
}): FlatCommandMenuItem => {
  const deactivateWorkflow =
    allFlatEntityMaps.flatCommandMenuItemMaps.byUniversalIdentifier[
      DEACTIVATE_WORKFLOW_UNIVERSAL_IDENTIFIER
    ];

  if (!isDefined(deactivateWorkflow)) {
    throw new Error('Standard Deactivate workflow command menu item missing');
  }

  return {
    ...deactivateWorkflow,
    label,
    shortLabel,
    conditionalAvailabilityExpression,
  };
};

const buildUpdate = (deactivateWorkflow: FlatCommandMenuItem) =>
  buildDeactivateVersionCommandUpdate({
    flatCommandMenuItemByUniversalIdentifier: {
      [DEACTIVATE_WORKFLOW_UNIVERSAL_IDENTIFIER]: deactivateWorkflow,
    },
    now: NOW,
  });

describe('buildDeactivateVersionCommandUpdate', () => {
  it('renames the former standard command and limits it to the active version on screen', () => {
    const deactivateWorkflow = buildDeactivateWorkflow({
      label: 'Deactivate Workflow',
      shortLabel: 'Deactivate',
      conditionalAvailabilityExpression: FORMER_EXPRESSION,
    });

    expect(buildUpdate(deactivateWorkflow)).toEqual([
      {
        ...deactivateWorkflow,
        label: 'Deactivate Version',
        shortLabel: 'Deactivate Version',
        conditionalAvailabilityExpression: CURRENT_EXPRESSION,
        updatedAt: NOW,
      },
    ]);
  });

  it('keeps customised fields and still updates the standard ones', () => {
    const deactivateWorkflow = buildDeactivateWorkflow({
      label: 'Pause',
      shortLabel: 'Deactivate',
      conditionalAvailabilityExpression: 'isInSidePanel',
    });

    expect(buildUpdate(deactivateWorkflow)).toEqual([
      {
        ...deactivateWorkflow,
        shortLabel: 'Deactivate Version',
        updatedAt: NOW,
      },
    ]);
  });

  it('skips items already updated or fully customised', () => {
    expect(
      buildUpdate(
        buildDeactivateWorkflow({
          label: 'Deactivate Version',
          shortLabel: 'Deactivate Version',
          conditionalAvailabilityExpression: CURRENT_EXPRESSION,
        }),
      ),
    ).toEqual([]);
    expect(
      buildUpdate(
        buildDeactivateWorkflow({
          label: 'Pause',
          shortLabel: 'Pause',
          conditionalAvailabilityExpression: 'isInSidePanel',
        }),
      ),
    ).toEqual([]);
  });

  it('skips workspaces without the item', () => {
    expect(
      buildDeactivateVersionCommandUpdate({
        flatCommandMenuItemByUniversalIdentifier: {},
        now: NOW,
      }),
    ).toEqual([]);
  });
});
