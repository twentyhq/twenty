import { evaluateConditionalEvaluationExpression } from 'twenty-shared/conditional-evaluation';

import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';

const INBOX_COMMAND_MENU_ITEM_NAMES = [
  'markAiChatAsDone',
  'reopenAiChat',
  'unsnoozeAiChat',
  'snoozeAiChat',
] as const;

type InboxScope = 'INBOX' | 'SNOOZED' | 'ARCHIVED';

const getAvailableInboxCommandsForChats = (
  chats: { scope: InboxScope; conversationType?: string }[],
) =>
  INBOX_COMMAND_MENU_ITEM_NAMES.filter((name) =>
    evaluateConditionalEvaluationExpression(
      STANDARD_COMMAND_MENU_ITEMS[name].conditionalAvailabilityExpression,
      {
        numberOfSelectedRecords: chats.length,
        permissionFlags: { AI: true },
        featureFlags: { IS_AI_CHAT_INBOX_ENABLED: true },
        selectedRecords: chats.map(({ scope, conversationType }, index) => ({
          id: `thread-${index}`,
          deletedAt: null,
          conversationType,
          inboxStatus: { scope, isUnread: false, event: null },
        })),
      },
    ),
  );

const getAvailableInboxCommands = (...scopes: InboxScope[]) =>
  getAvailableInboxCommandsForChats(scopes.map((scope) => ({ scope })));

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

  it('offers no status command on a direct message', () => {
    for (const scope of ['INBOX', 'SNOOZED', 'ARCHIVED'] as const) {
      expect(
        getAvailableInboxCommandsForChats([
          { scope, conversationType: 'DIRECT_MESSAGE' },
        ]),
      ).toEqual([]);
    }
  });

  it('offers no status command when a direct message is selected', () => {
    expect(
      getAvailableInboxCommandsForChats([
        { scope: 'INBOX' },
        { scope: 'INBOX', conversationType: 'DIRECT_MESSAGE' },
      ]),
    ).toEqual([]);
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
