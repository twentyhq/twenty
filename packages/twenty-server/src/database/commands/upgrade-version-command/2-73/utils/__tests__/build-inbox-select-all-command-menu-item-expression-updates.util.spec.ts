import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { CommandMenuItemAvailabilityType } from 'twenty-shared/types';

import { buildInboxSelectAllCommandMenuItemExpressionUpdates } from 'src/database/commands/upgrade-version-command/2-73/utils/build-inbox-select-all-command-menu-item-expression-updates.util';
import { EngineComponentKey } from 'src/engine/metadata-modules/command-menu-item/enums/engine-component-key.enum';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';

const CREATED_AT = '2026-12-01T00:00:00.000Z';
const NOW = '2026-12-09T00:00:00.000Z';
const SNOOZE_UNIVERSAL_IDENTIFIER = '9fbb747d-2e09-4822-a1e5-6792d0a28fb7';
const FORMER_SNOOZE_EXPRESSION =
  'numberOfSelectedRecords >= 1 and permissionFlags.AI and featureFlags.IS_AI_CHAT_INBOX_ENABLED and noneDefined(selectedRecords, "deletedAt") and everyDefined(selectedRecords, "inboxStatus") and noneEquals(selectedRecords, "inboxStatus.scope", "SNOOZED")';

const buildCommandMenuItem = (
  overrides: Partial<FlatCommandMenuItem>,
): FlatCommandMenuItem => ({
  id: 'command-menu-item-id',
  universalIdentifier: SNOOZE_UNIVERSAL_IDENTIFIER,
  applicationId: 'application-id',
  applicationUniversalIdentifier:
    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
  workspaceId: 'workspace-id',
  label: 'Snooze',
  shortLabel: 'Snooze',
  icon: 'IconZzz',
  position: 77,
  isPinned: true,
  availabilityType: CommandMenuItemAvailabilityType.RECORD_SELECTION,
  conditionalAvailability: null,
  conditionalAvailabilityExpression: FORMER_SNOOZE_EXPRESSION,
  conditionalPinned: null,
  conditionalPinnedExpression: null,
  frontComponentId: null,
  frontComponentUniversalIdentifier: null,
  engineComponentKey: EngineComponentKey.SNOOZE_AI_CHAT,
  payload: null,
  hotKeys: ['H'],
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
          'numberOfSelectedRecords >= 1 and permissionFlags.AI and featureFlags.IS_AI_CHAT_INBOX_ENABLED and not hasAnySoftDeleteFilterOnView and (isSelectAll or (noneDefined(selectedRecords, "deletedAt") and everyDefined(selectedRecords, "inboxStatus") and noneEquals(selectedRecords, "inboxStatus.scope", "SNOOZED")))',
        updatedAt: NOW,
      }),
    ]);
  });

  it('leaves rewritten and customized items alone', () => {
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
        ],
        now: NOW,
      }),
    ).toEqual([]);
  });

  it('leaves done, reopen and unsnooze restricted to explicit selections', () => {
    const commandMenuItems = [
      {
        universalIdentifier: 'be18e927-4873-496d-bc12-b767b995653f',
        scope: 'INBOX',
      },
      {
        universalIdentifier: 'c3166829-0e0e-4821-9851-de5cf18945f3',
        scope: 'ARCHIVED',
      },
      {
        universalIdentifier: '0fdab734-1e64-498d-8d3b-606e7f64d224',
        scope: 'SNOOZED',
      },
    ].map(({ universalIdentifier, scope }) =>
      buildCommandMenuItem({
        universalIdentifier,
        conditionalAvailabilityExpression: `numberOfSelectedRecords >= 1 and permissionFlags.AI and featureFlags.IS_AI_CHAT_INBOX_ENABLED and noneDefined(selectedRecords, "deletedAt") and everyEquals(selectedRecords, "inboxStatus.scope", "${scope}")`,
      }),
    );

    expect(
      buildInboxSelectAllCommandMenuItemExpressionUpdates({
        commandMenuItems,
        now: NOW,
      }),
    ).toEqual([]);
  });
});
