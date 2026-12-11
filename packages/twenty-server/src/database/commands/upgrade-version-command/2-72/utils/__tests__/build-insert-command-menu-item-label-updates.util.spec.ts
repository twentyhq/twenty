import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { CommandMenuItemAvailabilityType } from 'twenty-shared/types';

import { buildInsertCommandMenuItemLabelUpdates } from 'src/database/commands/upgrade-version-command/2-72/utils/build-insert-command-menu-item-label-updates.util';
import { EngineComponentKey } from 'src/engine/metadata-modules/command-menu-item/enums/engine-component-key.enum';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';

const CREATED_AT = '2026-12-01T00:00:00.000Z';
const NOW = '2026-12-09T00:00:00.000Z';
const ADD_BLOCK_UNIVERSAL_IDENTIFIER = '5c8a2f41-97be-4f3d-9a46-2f18d17f30a2';

const buildCommandMenuItem = (
  overrides: Partial<FlatCommandMenuItem>,
): FlatCommandMenuItem => ({
  id: 'command-menu-item-id',
  universalIdentifier: 'command-menu-item-universal-identifier',
  applicationId: 'application-id',
  applicationUniversalIdentifier:
    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
  workspaceId: 'workspace-id',
  label: 'Label',
  shortLabel: null,
  icon: null,
  position: 0,
  isPinned: false,
  availabilityType: CommandMenuItemAvailabilityType.GLOBAL,
  conditionalAvailabilityExpression: null,
  conditionalPinnedExpression: null,
  conditionalAvailability: null,
  conditionalPinned: null,
  frontComponentId: null,
  frontComponentUniversalIdentifier: null,
  engineComponentKey: EngineComponentKey.NAVIGATION,
  payload: null,
  hotKeys: null,
  workflowVersionId: null,
  coreWorkflowVersionId: null,
  availabilityNativePageKey: null,
  availabilityObjectMetadataId: null,
  availabilityObjectMetadataUniversalIdentifier: null,
  navigationTargetObjectMetadataId: null,
  navigationTargetObjectMetadataUniversalIdentifier: null,
  pageLayoutId: null,
  pageLayoutUniversalIdentifier: null,
  isActive: true,
  isSystemSideEffect: false,
  overrides: null,
  universalOverrides: null,
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
  ...overrides,
});

describe('buildInsertCommandMenuItemLabelUpdates', () => {
  it('should rename the standard Add Block label and short label to Insert', () => {
    expect(
      buildInsertCommandMenuItemLabelUpdates({
        commandMenuItems: [
          buildCommandMenuItem({
            universalIdentifier: ADD_BLOCK_UNIVERSAL_IDENTIFIER,
            label: 'Add Block',
            shortLabel: 'Add Block',
          }),
        ],
        now: NOW,
      }),
    ).toEqual([
      buildCommandMenuItem({
        universalIdentifier: ADD_BLOCK_UNIVERSAL_IDENTIFIER,
        label: 'Insert',
        shortLabel: 'Insert',
        updatedAt: NOW,
      }),
    ]);
  });

  it('should keep a label the workspace has already changed', () => {
    expect(
      buildInsertCommandMenuItemLabelUpdates({
        commandMenuItems: [
          buildCommandMenuItem({
            universalIdentifier: ADD_BLOCK_UNIVERSAL_IDENTIFIER,
            label: 'Add content',
            shortLabel: 'Add Block',
          }),
        ],
        now: NOW,
      }),
    ).toEqual([
      buildCommandMenuItem({
        universalIdentifier: ADD_BLOCK_UNIVERSAL_IDENTIFIER,
        label: 'Add content',
        shortLabel: 'Insert',
        updatedAt: NOW,
      }),
    ]);
  });

  it('should leave other command menu items and already renamed ones untouched', () => {
    expect(
      buildInsertCommandMenuItemLabelUpdates({
        commandMenuItems: [
          buildCommandMenuItem({
            universalIdentifier: ADD_BLOCK_UNIVERSAL_IDENTIFIER,
            label: 'Insert',
            shortLabel: 'Insert',
          }),
          buildCommandMenuItem({ label: 'Add Block', shortLabel: 'Add Block' }),
          buildCommandMenuItem({
            universalIdentifier: ADD_BLOCK_UNIVERSAL_IDENTIFIER,
            applicationUniversalIdentifier: 'custom-application',
            label: 'Add Block',
          }),
        ],
        now: NOW,
      }),
    ).toEqual([]);
  });
});
