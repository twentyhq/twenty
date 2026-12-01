import { isDefined } from 'twenty-shared/utils';

import { buildDeactivateWorkflowLabelUpdate } from 'src/database/commands/upgrade-version-command/2-66/utils/build-deactivate-workflow-label-update.util';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';
import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';

const NOW = '2026-12-01T12:00:00.000Z';
const DEACTIVATE_WORKFLOW_UNIVERSAL_IDENTIFIER =
  STANDARD_COMMAND_MENU_ITEMS.deactivateWorkflow.universalIdentifier;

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
}: {
  label: string;
  shortLabel: string;
}): FlatCommandMenuItem => {
  const deactivateWorkflow =
    allFlatEntityMaps.flatCommandMenuItemMaps.byUniversalIdentifier[
      DEACTIVATE_WORKFLOW_UNIVERSAL_IDENTIFIER
    ];

  if (!isDefined(deactivateWorkflow)) {
    throw new Error('Standard Deactivate workflow command menu item missing');
  }

  return { ...deactivateWorkflow, label, shortLabel };
};

const buildUpdate = (deactivateWorkflow: FlatCommandMenuItem) =>
  buildDeactivateWorkflowLabelUpdate({
    flatCommandMenuItemByUniversalIdentifier: {
      [DEACTIVATE_WORKFLOW_UNIVERSAL_IDENTIFIER]: deactivateWorkflow,
    },
    now: NOW,
  });

describe('buildDeactivateWorkflowLabelUpdate', () => {
  it('renames the former standard labels', () => {
    const deactivateWorkflow = buildDeactivateWorkflow({
      label: 'Deactivate Workflow',
      shortLabel: 'Deactivate',
    });

    expect(buildUpdate(deactivateWorkflow)).toEqual([
      {
        ...deactivateWorkflow,
        label: 'Deactivate Active Version',
        shortLabel: 'Deactivate Active Version',
        updatedAt: NOW,
      },
    ]);
  });

  it('keeps a customised label and still renames the standard short label', () => {
    const deactivateWorkflow = buildDeactivateWorkflow({
      label: 'Pause',
      shortLabel: 'Deactivate',
    });

    expect(buildUpdate(deactivateWorkflow)).toEqual([
      {
        ...deactivateWorkflow,
        shortLabel: 'Deactivate Active Version',
        updatedAt: NOW,
      },
    ]);
  });

  it('skips items already renamed or fully customised', () => {
    expect(
      buildUpdate(
        buildDeactivateWorkflow({
          label: 'Deactivate Active Version',
          shortLabel: 'Deactivate Active Version',
        }),
      ),
    ).toEqual([]);
    expect(
      buildUpdate(
        buildDeactivateWorkflow({ label: 'Pause', shortLabel: 'Pause' }),
      ),
    ).toEqual([]);
  });

  it('skips workspaces without the item', () => {
    expect(
      buildDeactivateWorkflowLabelUpdate({
        flatCommandMenuItemByUniversalIdentifier: {},
        now: NOW,
      }),
    ).toEqual([]);
  });
});
