import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { CommandMenuItemAvailabilityType } from 'twenty-shared/types';

import { buildCommandMenuItemLabelWithoutGoToUpdates } from 'src/database/commands/upgrade-version-command/2-70/utils/build-command-menu-item-label-without-go-to-updates.util';
import { EngineComponentKey } from 'src/engine/metadata-modules/command-menu-item/enums/engine-component-key.enum';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { NAVIGATION_INTERPOLATED_LABEL } from 'src/engine/metadata-modules/flat-command-menu-item/utils/build-object-navigation-universal-flat-command-menu-item.util';
import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';

const CREATED_AT = '2026-12-01T00:00:00.000Z';
const NOW = '2026-12-07T00:00:00.000Z';
const CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER = 'custom-application';

const GO_TO_SECURITY_UNIVERSAL_IDENTIFIER =
  STANDARD_COMMAND_MENU_ITEMS.goToSettingsSecurity.universalIdentifier;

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
  frontComponentId: null,
  frontComponentUniversalIdentifier: null,
  engineComponentKey: EngineComponentKey.NAVIGATION,
  payload: null,
  hotKeys: null,
  workflowVersionId: null,
  coreWorkflowVersionId: null,
  availabilityCoreObjectName: null,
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

const buildObjectNavigationCommandMenuItem = (
  overrides: Partial<FlatCommandMenuItem>,
): FlatCommandMenuItem =>
  buildCommandMenuItem({
    universalIdentifier: 'object-navigation-universal-identifier',
    label: 'Go to {objectLabelPlural}',
    navigationTargetObjectMetadataId: 'object-metadata-id',
    navigationTargetObjectMetadataUniversalIdentifier:
      'object-metadata-universal-identifier',
    ...overrides,
  });

describe('buildCommandMenuItemLabelWithoutGoToUpdates', () => {
  it('should move every standard Go to command still on its former label to the current standard label', () => {
    const standardItemsOnFormerLabels = Object.values(
      STANDARD_COMMAND_MENU_ITEMS,
    ).map((definition) =>
      buildCommandMenuItem({
        universalIdentifier: definition.universalIdentifier,
        label: `Go to ${definition.label}`,
      }),
    );

    const updates = buildCommandMenuItemLabelWithoutGoToUpdates({
      commandMenuItems: standardItemsOnFormerLabels,
      now: NOW,
    });

    const currentLabelByUniversalIdentifier = Object.fromEntries(
      Object.values(STANDARD_COMMAND_MENU_ITEMS).map((definition) => [
        definition.universalIdentifier,
        definition.label,
      ]),
    );

    expect(updates).toHaveLength(17);

    for (const update of updates) {
      expect(update.label).toBe(
        currentLabelByUniversalIdentifier[update.universalIdentifier],
      );
      expect(update.updatedAt).toBe(NOW);
    }
  });

  it('should leave a renamed or already migrated standard Go to command untouched', () => {
    expect(
      buildCommandMenuItemLabelWithoutGoToUpdates({
        commandMenuItems: [
          buildCommandMenuItem({
            universalIdentifier: GO_TO_SECURITY_UNIVERSAL_IDENTIFIER,
            label: 'Open security',
          }),
          buildCommandMenuItem({
            universalIdentifier: GO_TO_SECURITY_UNIVERSAL_IDENTIFIER,
            label: 'Security',
          }),
        ],
        now: NOW,
      }),
    ).toEqual([]);
  });

  it('should ignore a former standard label on an item owned by another application', () => {
    expect(
      buildCommandMenuItemLabelWithoutGoToUpdates({
        commandMenuItems: [
          buildCommandMenuItem({
            universalIdentifier: GO_TO_SECURITY_UNIVERSAL_IDENTIFIER,
            applicationUniversalIdentifier:
              CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
            label: 'Go to Security',
          }),
        ],
        now: NOW,
      }),
    ).toEqual([]);
  });

  it('should move object navigation commands of any application to the current navigation label', () => {
    const customObjectNavigationItem = buildObjectNavigationCommandMenuItem({
      applicationUniversalIdentifier: CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
    });

    expect(
      buildCommandMenuItemLabelWithoutGoToUpdates({
        commandMenuItems: [customObjectNavigationItem, undefined],
        now: NOW,
      }),
    ).toEqual([
      {
        ...customObjectNavigationItem,
        label: NAVIGATION_INTERPOLATED_LABEL,
        updatedAt: NOW,
      },
    ]);
  });

  it('should leave object navigation commands that are migrated, renamed or not navigating to an object untouched', () => {
    expect(
      buildCommandMenuItemLabelWithoutGoToUpdates({
        commandMenuItems: [
          buildObjectNavigationCommandMenuItem({
            label: NAVIGATION_INTERPOLATED_LABEL,
          }),
          buildObjectNavigationCommandMenuItem({
            label: 'Open {objectLabelPlural}',
          }),
          buildObjectNavigationCommandMenuItem({
            navigationTargetObjectMetadataId: null,
          }),
          buildObjectNavigationCommandMenuItem({
            engineComponentKey: EngineComponentKey.CREATE_NEW_RECORD,
          }),
        ],
        now: NOW,
      }),
    ).toEqual([]);
  });
});
