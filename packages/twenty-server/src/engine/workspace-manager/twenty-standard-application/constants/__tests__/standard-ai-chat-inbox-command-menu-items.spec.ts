import { evaluateConditionalEvaluationExpression } from 'twenty-shared/conditional-evaluation';

import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';

const INBOX_COMMAND_MENU_ITEM_NAMES = [
  'markAiChatAsDone',
  'reopenAiChat',
  'unsnoozeAiChat',
  'snoozeAiChat',
] as const;

type InboxScope = 'INBOX' | 'SNOOZED' | 'ARCHIVED';

const SELECTION_CONTEXT = {
  isSelectAll: false,
  hasAnySoftDeleteFilterOnView: false,
  currentView: null,
};

const getAvailableInboxCommands = (...scopes: InboxScope[]) =>
  INBOX_COMMAND_MENU_ITEM_NAMES.filter((name) =>
    evaluateConditionalEvaluationExpression(
      STANDARD_COMMAND_MENU_ITEMS[name].conditionalAvailabilityExpression,
      {
        ...SELECTION_CONTEXT,
        numberOfSelectedRecords: scopes.length,
        permissionFlags: { AI: true },
        featureFlags: { IS_AI_CHAT_INBOX_ENABLED: true },
        selectedRecords: scopes.map((scope, index) => ({
          id: `thread-${index}`,
          deletedAt: null,
          inboxStatus: { scope, isUnread: false, event: null },
        })),
      },
    ),
  );

const getAvailableInboxCommandsOnSelectAll = ({
  presetFilter,
  loadedScope,
}: {
  presetFilter: string;
  loadedScope: InboxScope;
}) =>
  INBOX_COMMAND_MENU_ITEM_NAMES.filter((name) =>
    evaluateConditionalEvaluationExpression(
      STANDARD_COMMAND_MENU_ITEMS[name].conditionalAvailabilityExpression,
      {
        ...SELECTION_CONTEXT,
        isSelectAll: true,
        currentView: { id: 'view-id', universalIdentifier: null, presetFilter },
        numberOfSelectedRecords: 40,
        permissionFlags: { AI: true },
        featureFlags: { IS_AI_CHAT_INBOX_ENABLED: true },
        selectedRecords: [
          {
            id: 'thread-0',
            deletedAt: null,
            inboxStatus: { scope: loadedScope, isUnread: false, event: null },
          },
        ],
      },
    ),
  );

const SUBSCRIPTION_COMMAND_MENU_ITEM_NAMES = [
  'subscribeToAiChat',
  'unsubscribeFromAiChat',
] as const;

const getAvailableSubscriptionCommands = (
  ...subscriptions: (boolean | 'assignedToMe')[]
) =>
  SUBSCRIPTION_COMMAND_MENU_ITEM_NAMES.filter((name) =>
    evaluateConditionalEvaluationExpression(
      STANDARD_COMMAND_MENU_ITEMS[name].conditionalAvailabilityExpression,
      {
        ...SELECTION_CONTEXT,
        numberOfSelectedRecords: subscriptions.length,
        permissionFlags: { AI: true },
        featureFlags: { IS_AI_CHAT_INBOX_ENABLED: true },
        selectedRecords: subscriptions.map((subscription, index) => ({
          id: `thread-${index}`,
          deletedAt: null,
          inboxStatus: {
            scope: 'INBOX',
            isUnread: false,
            isSubscribed: subscription !== false,
            isAssignedToMe: subscription === 'assignedToMe',
            event: null,
          },
        })),
      },
    ),
  );

describe('AI chat inbox command menu items', () => {
  it('offers nothing while the inbox feature flag is off', () => {
    const availableCommandMenuItemNames = (
      [
        ...INBOX_COMMAND_MENU_ITEM_NAMES,
        ...SUBSCRIPTION_COMMAND_MENU_ITEM_NAMES,
        'markAiChatAsRead',
        'markAiChatAsUnread',
        'assignAiChat',
      ] as const
    ).filter((name) =>
      evaluateConditionalEvaluationExpression(
        STANDARD_COMMAND_MENU_ITEMS[name].conditionalAvailabilityExpression,
        {
          ...SELECTION_CONTEXT,
          numberOfSelectedRecords: 1,
          permissionFlags: { AI: true },
          featureFlags: { IS_AI_CHAT_INBOX_ENABLED: false },
          selectedRecords: [
            {
              id: 'thread-0',
              deletedAt: null,
              inboxStatus: {
                scope: 'INBOX',
                isUnread: true,
                isSubscribed: true,
                isAssignedToMe: false,
                event: null,
              },
              recordPermissions: { canUpdate: true },
            },
          ],
        },
      ),
    );

    expect(availableCommandMenuItemNames).toEqual([]);
  });

  it('offers done and snooze on an open chat', () => {
    expect(getAvailableInboxCommands('INBOX')).toEqual([
      'markAiChatAsDone',
      'snoozeAiChat',
    ]);
  });

  it('offers only unsnooze on a snoozed chat', () => {
    expect(getAvailableInboxCommands('SNOOZED')).toEqual(['unsnoozeAiChat']);
  });

  it('offers reopen and snooze on a done chat', () => {
    expect(getAvailableInboxCommands('ARCHIVED')).toEqual([
      'reopenAiChat',
      'snoozeAiChat',
    ]);
  });

  it('offers done and snooze on several open chats', () => {
    expect(getAvailableInboxCommands('INBOX', 'INBOX')).toEqual([
      'markAiChatAsDone',
      'snoozeAiChat',
    ]);
  });

  it('offers only what every selected chat allows', () => {
    expect(getAvailableInboxCommands('INBOX', 'ARCHIVED')).toEqual([
      'snoozeAiChat',
    ]);
  });

  it('offers on select all what the view preset allows', () => {
    expect(
      getAvailableInboxCommandsOnSelectAll({
        presetFilter: 'INBOX_OPEN',
        loadedScope: 'INBOX',
      }),
    ).toEqual(['markAiChatAsDone', 'snoozeAiChat']);
    expect(
      getAvailableInboxCommandsOnSelectAll({
        presetFilter: 'INBOX_CHANNEL_DONE',
        loadedScope: 'ARCHIVED',
      }),
    ).toEqual(['reopenAiChat', 'snoozeAiChat']);
  });

  it('offers unsubscribe on followed chats', () => {
    expect(getAvailableSubscriptionCommands(true, true)).toEqual([
      'unsubscribeFromAiChat',
    ]);
  });

  it('offers subscribe on unfollowed chats', () => {
    expect(getAvailableSubscriptionCommands(false)).toEqual([
      'subscribeToAiChat',
    ]);
  });

  it('offers neither on a mix of followed and unfollowed chats', () => {
    expect(getAvailableSubscriptionCommands(true, false)).toEqual([]);
  });

  it('keeps the assignee subscribed', () => {
    expect(getAvailableSubscriptionCommands(true, 'assignedToMe')).toEqual([]);
  });
});
