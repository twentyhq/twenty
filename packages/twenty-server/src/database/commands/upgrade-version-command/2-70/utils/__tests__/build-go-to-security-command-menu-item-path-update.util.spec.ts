import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';

import {
  buildGoToSecurityCommandMenuItemPathUpdate,
  GO_TO_SECURITY_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  LEGACY_GO_TO_SECURITY_PATH,
} from 'src/database/commands/upgrade-version-command/2-70/utils/build-go-to-security-command-menu-item-path-update.util';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';

const CREATED_AT = '2026-12-01T00:00:00.000Z';
const NOW = '2026-12-04T00:00:00.000Z';

const GO_TO_SECURITY_DEFINITION =
  STANDARD_COMMAND_MENU_ITEMS.goToSettingsSecurity;

const buildGoToSecurityCommandMenuItem = ({
  path,
  applicationUniversalIdentifier = TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
}: {
  path: string;
  applicationUniversalIdentifier?: string;
}): FlatCommandMenuItem => ({
  id: 'go-to-security-command-menu-item-id',
  universalIdentifier: GO_TO_SECURITY_DEFINITION.universalIdentifier,
  applicationId: 'application-id',
  applicationUniversalIdentifier,
  workspaceId: 'workspace-id',
  label: GO_TO_SECURITY_DEFINITION.label,
  shortLabel: GO_TO_SECURITY_DEFINITION.shortLabel,
  icon: GO_TO_SECURITY_DEFINITION.icon,
  position: GO_TO_SECURITY_DEFINITION.position,
  isPinned: GO_TO_SECURITY_DEFINITION.isPinned,
  availabilityType: GO_TO_SECURITY_DEFINITION.availabilityType,
  conditionalAvailabilityExpression:
    GO_TO_SECURITY_DEFINITION.conditionalAvailabilityExpression,
  conditionalPinnedExpression: null,
  conditionalAvailability: null,
  conditionalPinned: null,
  frontComponentId: null,
  frontComponentUniversalIdentifier: null,
  engineComponentKey: GO_TO_SECURITY_DEFINITION.engineComponentKey,
  payload: { path },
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
});

describe('buildGoToSecurityCommandMenuItemPathUpdate', () => {
  it('targets the standard Go to Security command', () => {
    expect(GO_TO_SECURITY_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER).toBe(
      GO_TO_SECURITY_DEFINITION.universalIdentifier,
    );
  });

  it('points the legacy path at the General page Security tab', () => {
    const result = buildGoToSecurityCommandMenuItemPathUpdate({
      existingCommandMenuItem: buildGoToSecurityCommandMenuItem({
        path: LEGACY_GO_TO_SECURITY_PATH,
      }),
      now: NOW,
    });

    expect(result?.payload).toEqual({ path: '/settings/general#security' });
    expect(result?.updatedAt).toBe(NOW);
  });

  it('matches the path new workspaces get from the standard definition', () => {
    const result = buildGoToSecurityCommandMenuItemPathUpdate({
      existingCommandMenuItem: buildGoToSecurityCommandMenuItem({
        path: LEGACY_GO_TO_SECURITY_PATH,
      }),
      now: NOW,
    });

    expect(result?.payload).toEqual(GO_TO_SECURITY_DEFINITION.payload);
  });

  it('leaves an already migrated command untouched', () => {
    expect(
      buildGoToSecurityCommandMenuItemPathUpdate({
        existingCommandMenuItem: buildGoToSecurityCommandMenuItem({
          path: '/settings/general#security',
        }),
        now: NOW,
      }),
    ).toBeUndefined();
  });

  it('leaves a customized path untouched', () => {
    expect(
      buildGoToSecurityCommandMenuItemPathUpdate({
        existingCommandMenuItem: buildGoToSecurityCommandMenuItem({
          path: '/settings/custom',
        }),
        now: NOW,
      }),
    ).toBeUndefined();
  });

  it('ignores a command owned by another application', () => {
    expect(
      buildGoToSecurityCommandMenuItemPathUpdate({
        existingCommandMenuItem: buildGoToSecurityCommandMenuItem({
          path: LEGACY_GO_TO_SECURITY_PATH,
          applicationUniversalIdentifier: 'custom-application',
        }),
        now: NOW,
      }),
    ).toBeUndefined();
  });

  it('does nothing when the command is missing', () => {
    expect(
      buildGoToSecurityCommandMenuItemPathUpdate({
        existingCommandMenuItem: undefined,
        now: NOW,
      }),
    ).toBeUndefined();
  });
});
