import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { CommandMenuItemAvailabilityType } from 'twenty-shared/types';

import { buildCampaignEmailCommandMenuItemUpdates } from 'src/database/commands/upgrade-version-command/2-73/utils/build-campaign-email-command-menu-item-updates.util';
import { EngineComponentKey } from 'src/engine/metadata-modules/command-menu-item/enums/engine-component-key.enum';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';

const CREATED_AT = '2026-12-01T00:00:00.000Z';
const NOW = '2026-12-09T00:00:00.000Z';
const ADD_BLOCK_UNIVERSAL_IDENTIFIER =
  STANDARD_COMMAND_MENU_ITEMS.emailBlockSettings.universalIdentifier;
const EMAIL_STYLE_UNIVERSAL_IDENTIFIER =
  STANDARD_COMMAND_MENU_ITEMS.emailPageStyle.universalIdentifier;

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

describe('buildCampaignEmailCommandMenuItemUpdates', () => {
  it('should rename the standard Add Block label and short label to Insert', () => {
    expect(
      buildCampaignEmailCommandMenuItemUpdates({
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
      buildCampaignEmailCommandMenuItemUpdates({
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

  it('should pin Email Style and shorten its short label', () => {
    expect(
      buildCampaignEmailCommandMenuItemUpdates({
        commandMenuItems: [
          buildCommandMenuItem({
            universalIdentifier: EMAIL_STYLE_UNIVERSAL_IDENTIFIER,
            label: 'Email Style',
            shortLabel: 'Email Style',
            isPinned: false,
          }),
        ],
        now: NOW,
      }),
    ).toEqual([
      buildCommandMenuItem({
        universalIdentifier: EMAIL_STYLE_UNIVERSAL_IDENTIFIER,
        label: 'Email Style',
        shortLabel: 'Style',
        isPinned: true,
        updatedAt: NOW,
      }),
    ]);
  });

  it('should leave other command menu items and already renamed ones untouched', () => {
    expect(
      buildCampaignEmailCommandMenuItemUpdates({
        commandMenuItems: [
          buildCommandMenuItem({
            universalIdentifier: ADD_BLOCK_UNIVERSAL_IDENTIFIER,
            label: 'Insert',
            shortLabel: 'Insert',
          }),
          buildCommandMenuItem({
            universalIdentifier: EMAIL_STYLE_UNIVERSAL_IDENTIFIER,
            shortLabel: 'Style',
            isPinned: true,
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
