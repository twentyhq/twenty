import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { fromCommandMenuItemExpressionsToConditionalRules } from 'src/engine/metadata-modules/flat-command-menu-item/utils/from-command-menu-item-expressions-to-conditional-rules.util';

type InboxSelectionRule = {
  minimumNumberOfSelectedRecords: number;
  selectedRecordChecks: string;
  selectAllCondition?: string;
};

const INBOX_SELECTION_RULE_BY_UNIVERSAL_IDENTIFIER: Record<
  string,
  InboxSelectionRule
> = {
  '094d0b1f-91db-4e9a-ae8e-eed425b788b4': {
    minimumNumberOfSelectedRecords: 1,
    selectedRecordChecks:
      'noneDefined(selectedRecords, "deletedAt") and every(selectedRecords, "inboxStatus.isUnread")',
  },
  '3a7762aa-2090-4113-85a6-f41295b9aed6': {
    minimumNumberOfSelectedRecords: 1,
    selectedRecordChecks:
      'noneDefined(selectedRecords, "deletedAt") and everyEquals(selectedRecords, "inboxStatus.isUnread", false)',
  },
  'be18e927-4873-496d-bc12-b767b995653f': {
    minimumNumberOfSelectedRecords: 1,
    selectedRecordChecks:
      'noneDefined(selectedRecords, "deletedAt") and everyEquals(selectedRecords, "inboxStatus.scope", "INBOX")',
    selectAllCondition:
      '(isSelectAll and currentView.presetFilter != "INBOX_DONE" and currentView.presetFilter != "INBOX_CHANNEL_DONE")',
  },
  'c3166829-0e0e-4821-9851-de5cf18945f3': {
    minimumNumberOfSelectedRecords: 1,
    selectedRecordChecks:
      'noneDefined(selectedRecords, "deletedAt") and everyEquals(selectedRecords, "inboxStatus.scope", "ARCHIVED")',
    selectAllCondition:
      '(isSelectAll and currentView.presetFilter != "INBOX_OPEN" and currentView.presetFilter != "INBOX_MENTIONS" and currentView.presetFilter != "INBOX_CHANNEL_OPEN")',
  },
  '9fbb747d-2e09-4822-a1e5-6792d0a28fb7': {
    minimumNumberOfSelectedRecords: 1,
    selectedRecordChecks:
      'noneDefined(selectedRecords, "deletedAt") and everyDefined(selectedRecords, "inboxStatus") and noneEquals(selectedRecords, "inboxStatus.scope", "SNOOZED")',
  },
  'bf5345f0-14d3-438b-ab02-1daa5386743f': {
    minimumNumberOfSelectedRecords: 1,
    selectedRecordChecks:
      'noneDefined(selectedRecords, "deletedAt") and everyEquals(selectedRecords, "inboxStatus.isSubscribed", false) and noneEquals(selectedRecords, "conversationType", "DIRECT_MESSAGE")',
  },
  '31dbf857-d442-447a-be76-e4eb8ef34fcf': {
    minimumNumberOfSelectedRecords: 1,
    selectedRecordChecks:
      'noneDefined(selectedRecords, "deletedAt") and everyEquals(selectedRecords, "inboxStatus.isSubscribed", true) and noneEquals(selectedRecords, "inboxStatus.isAssignedToMe", true) and noneEquals(selectedRecords, "conversationType", "DIRECT_MESSAGE")',
  },
  '8e5a5bf5-fc62-4fe8-a419-a01051306668': {
    minimumNumberOfSelectedRecords: 2,
    selectedRecordChecks:
      'noneDefined(selectedRecords, "deletedAt") and noneEquals(selectedRecords, "recordPermissions.canUpdate", false)',
    selectAllCondition:
      '(isSelectAll and objectPermissions.canUpdateObjectRecords)',
  },
};

const buildInboxAvailabilityExpression = ({
  minimumNumberOfSelectedRecords,
  selectionCondition,
}: {
  minimumNumberOfSelectedRecords: number;
  selectionCondition: string;
}) =>
  `numberOfSelectedRecords >= ${minimumNumberOfSelectedRecords} and permissionFlags.AI and featureFlags.IS_AI_CHAT_INBOX_ENABLED and ${selectionCondition}`;

export const buildInboxSelectAllCommandMenuItemExpressionUpdates = ({
  commandMenuItems,
  now,
}: {
  commandMenuItems: FlatCommandMenuItem[];
  now: string;
}): FlatCommandMenuItem[] =>
  commandMenuItems.flatMap((commandMenuItem) => {
    const inboxSelectionRule =
      INBOX_SELECTION_RULE_BY_UNIVERSAL_IDENTIFIER[
        commandMenuItem.universalIdentifier
      ];

    if (
      commandMenuItem.applicationUniversalIdentifier !==
        TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER ||
      !isDefined(inboxSelectionRule)
    ) {
      return [];
    }

    const {
      minimumNumberOfSelectedRecords,
      selectedRecordChecks,
      selectAllCondition = 'isSelectAll',
    } = inboxSelectionRule;

    const formerExpression = buildInboxAvailabilityExpression({
      minimumNumberOfSelectedRecords,
      selectionCondition: selectedRecordChecks,
    });

    if (
      commandMenuItem.conditionalAvailabilityExpression !== formerExpression
    ) {
      return [];
    }

    const conditionalAvailabilityExpression = buildInboxAvailabilityExpression({
      minimumNumberOfSelectedRecords,
      selectionCondition: `not hasAnySoftDeleteFilterOnView and (${selectAllCondition} or (${selectedRecordChecks}))`,
    });

    return [
      {
        ...commandMenuItem,
        ...fromCommandMenuItemExpressionsToConditionalRules({
          conditionalAvailabilityExpression,
          conditionalPinnedExpression:
            commandMenuItem.conditionalPinnedExpression,
        }),
        conditionalAvailabilityExpression,
        updatedAt: now,
      },
    ];
  });
