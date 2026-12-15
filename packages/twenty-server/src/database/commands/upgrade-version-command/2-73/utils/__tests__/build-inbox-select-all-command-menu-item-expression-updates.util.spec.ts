import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { CommandMenuItemAvailabilityType } from 'twenty-shared/types';

import { buildInboxSelectAllCommandMenuItemExpressionUpdates } from 'src/database/commands/upgrade-version-command/2-73/utils/build-inbox-select-all-command-menu-item-expression-updates.util';
import { EngineComponentKey } from 'src/engine/metadata-modules/command-menu-item/enums/engine-component-key.enum';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';

const CREATED_AT = '2026-12-01T00:00:00.000Z';
const NOW = '2026-12-09T00:00:00.000Z';
const MARK_AS_DONE_UNIVERSAL_IDENTIFIER =
  'be18e927-4873-496d-bc12-b767b995653f';
const UNSNOOZE_UNIVERSAL_IDENTIFIER = '0fdab734-1e64-498d-8d3b-606e7f64d224';
const FORMER_MARK_AS_DONE_EXPRESSION =
  'numberOfSelectedRecords >= 1 and permissionFlags.AI and featureFlags.IS_AI_CHAT_INBOX_ENABLED and noneDefined(selectedRecords, "deletedAt") and everyEquals(selectedRecords, "inboxStatus.scope", "INBOX")';

const buildCommandMenuItem = (
  overrides: Partial<FlatCommandMenuItem>,
): FlatCommandMenuItem => ({
  id: 'command-menu-item-id',
  universalIdentifier: MARK_AS_DONE_UNIVERSAL_IDENTIFIER,
  applicationId: 'application-id',
  applicationUniversalIdentifier:
    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
  workspaceId: 'workspace-id',
  label: 'Mark as done',
  shortLabel: 'Done',
  icon: 'IconCheck',
  position: 75,
  isPinned: true,
  availabilityType: CommandMenuItemAvailabilityType.RECORD_SELECTION,
  conditionalAvailability: null,
  conditionalAvailabilityExpression: FORMER_MARK_AS_DONE_EXPRESSION,
  conditionalPinned: null,
  conditionalPinnedExpression: null,
  frontComponentId: null,
  frontComponentUniversalIdentifier: null,
  engineComponentKey: EngineComponentKey.MARK_AI_CHAT_AS_DONE,
  payload: null,
  hotKeys: ['E'],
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

describe('buildInboxSelectAllCommandMenuItemExpressionUpdates', () => {
  it('lets a standard inbox item with its former expression show on select all', () => {
    expect(
      buildInboxSelectAllCommandMenuItemExpressionUpdates({
        commandMenuItems: [buildCommandMenuItem({})],
        now: NOW,
      }),
    ).toEqual([
      buildCommandMenuItem({
        conditionalAvailability: expect.objectContaining({ type: 'GROUP' }),
        conditionalAvailabilityExpression:
          'numberOfSelectedRecords >= 1 and permissionFlags.AI and featureFlags.IS_AI_CHAT_INBOX_ENABLED and not hasAnySoftDeleteFilterOnView and ((isSelectAll and currentView.presetFilter != "INBOX_DONE" and currentView.presetFilter != "INBOX_CHANNEL_DONE") or (noneDefined(selectedRecords, "deletedAt") and everyEquals(selectedRecords, "inboxStatus.scope", "INBOX")))',
        updatedAt: NOW,
      }),
    ]);
  });

  it('leaves rewritten, changed and Unsnooze items alone', () => {
    const [rewrittenCommandMenuItem] =
      buildInboxSelectAllCommandMenuItemExpressionUpdates({
        commandMenuItems: [buildCommandMenuItem({})],
        now: NOW,
      });

    expect(
      buildInboxSelectAllCommandMenuItemExpressionUpdates({
        commandMenuItems: [
          rewrittenCommandMenuItem,
          buildCommandMenuItem({
            conditionalAvailabilityExpression: 'numberOfSelectedRecords >= 1',
          }),
          buildCommandMenuItem({
            universalIdentifier: UNSNOOZE_UNIVERSAL_IDENTIFIER,
            conditionalAvailabilityExpression:
              'numberOfSelectedRecords >= 1 and permissionFlags.AI and featureFlags.IS_AI_CHAT_INBOX_ENABLED and noneDefined(selectedRecords, "deletedAt") and everyEquals(selectedRecords, "inboxStatus.scope", "SNOOZED")',
          }),
        ],
        now: NOW,
      }),
    ).toEqual([]);
  });
});
