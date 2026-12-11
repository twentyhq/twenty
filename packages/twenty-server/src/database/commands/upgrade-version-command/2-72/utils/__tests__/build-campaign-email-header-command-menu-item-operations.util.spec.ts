import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { CommandMenuItemAvailabilityType } from 'twenty-shared/types';

import { buildCampaignEmailHeaderCommandMenuItemOperations } from 'src/database/commands/upgrade-version-command/2-72/utils/build-campaign-email-header-command-menu-item-operations.util';
import { EngineComponentKey } from 'src/engine/metadata-modules/command-menu-item/enums/engine-component-key.enum';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';

const CREATED_AT = '2026-12-01T00:00:00.000Z';
const NOW = '2026-12-09T00:00:00.000Z';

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

const PREVIEW = STANDARD_COMMAND_MENU_ITEMS.emailPreview.universalIdentifier;
const HTML = STANDARD_COMMAND_MENU_ITEMS.emailHtml.universalIdentifier;
const EMAIL_STYLE =
  STANDARD_COMMAND_MENU_ITEMS.emailPageStyle.universalIdentifier;

const STANDARD_BY_UNIVERSAL_IDENTIFIER = {
  [PREVIEW]: buildCommandMenuItem({ universalIdentifier: PREVIEW }),
  [HTML]: buildCommandMenuItem({ universalIdentifier: HTML }),
  [EMAIL_STYLE]: buildCommandMenuItem({
    universalIdentifier: EMAIL_STYLE,
    isPinned: true,
    shortLabel: 'Style',
  }),
};

describe('buildCampaignEmailHeaderCommandMenuItemOperations', () => {
  it('should create the missing commands and pin Email Style', () => {
    const emailStyle = buildCommandMenuItem({
      universalIdentifier: EMAIL_STYLE,
      isPinned: false,
      shortLabel: 'Email Style',
    });

    expect(
      buildCampaignEmailHeaderCommandMenuItemOperations({
        existingByUniversalIdentifier: { [EMAIL_STYLE]: emailStyle },
        standardByUniversalIdentifier: STANDARD_BY_UNIVERSAL_IDENTIFIER,
        now: NOW,
      }),
    ).toEqual({
      commandMenuItemsToCreate: [
        STANDARD_BY_UNIVERSAL_IDENTIFIER[PREVIEW],
        STANDARD_BY_UNIVERSAL_IDENTIFIER[HTML],
      ],
      commandMenuItemsToUpdate: [
        { ...emailStyle, isPinned: true, shortLabel: 'Style', updatedAt: NOW },
      ],
    });
  });

  it('should change nothing in a workspace that already has them', () => {
    expect(
      buildCampaignEmailHeaderCommandMenuItemOperations({
        existingByUniversalIdentifier: STANDARD_BY_UNIVERSAL_IDENTIFIER,
        standardByUniversalIdentifier: STANDARD_BY_UNIVERSAL_IDENTIFIER,
        now: NOW,
      }),
    ).toEqual({ commandMenuItemsToCreate: [], commandMenuItemsToUpdate: [] });
  });

  it('should create nothing in a workspace without campaigns', () => {
    expect(
      buildCampaignEmailHeaderCommandMenuItemOperations({
        existingByUniversalIdentifier: {},
        standardByUniversalIdentifier: {},
        now: NOW,
      }),
    ).toEqual({ commandMenuItemsToCreate: [], commandMenuItemsToUpdate: [] });
  });
});
