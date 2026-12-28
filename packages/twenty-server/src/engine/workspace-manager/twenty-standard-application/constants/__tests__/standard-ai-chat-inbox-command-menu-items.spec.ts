import { evaluateConditionalEvaluationExpression } from 'twenty-shared/conditional-evaluation';

import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';

const INBOX_COMMAND_MENU_ITEM_NAMES = [
  'markAiChatAsDone',
  'reopenAiChat',
  'unsnoozeAiChat',
  'snoozeAiChat',
] as const;

const SUBSCRIPTION_COMMAND_MENU_ITEM_NAMES = [
  'subscribeToAiChat',
  'unsubscribeFromAiChat',
] as const;

const AI_CHAT_COMMAND_MENU_ITEM_NAMES = [
  ...INBOX_COMMAND_MENU_ITEM_NAMES,
  ...SUBSCRIPTION_COMMAND_MENU_ITEM_NAMES,
  'markAiChatAsRead',
  'markAiChatAsUnread',
  'assignAiChat',
] as const;

type AiChatCommandMenuItemName =
  (typeof AI_CHAT_COMMAND_MENU_ITEM_NAMES)[number];

type InboxScope = 'INBOX' | 'SNOOZED' | 'ARCHIVED';

const getAvailableCommandMenuItemNames = ({
  commandMenuItemNames,
  context,
}: {
  commandMenuItemNames: readonly AiChatCommandMenuItemName[];
  context: Parameters<typeof evaluateConditionalEvaluationExpression>[1];
}) =>
  commandMenuItemNames.filter((name) =>
    evaluateConditionalEvaluationExpression(
      STANDARD_COMMAND_MENU_ITEMS[name].conditionalAvailabilityExpression,
      {
        isSelectAll: false,
        hasAnySoftDeleteFilterOnView: false,
        currentView: null,
        permissionFlags: { AI: true },
        featureFlags: { IS_AI_CHAT_INBOX_ENABLED: true },
        ...context,
      },
    ),
  );

const getAvailableInboxCommands = (...scopes: InboxScope[]) =>
  getAvailableCommandMenuItemNames({
    commandMenuItemNames: INBOX_COMMAND_MENU_ITEM_NAMES,
    context: {
      numberOfSelectedRecords: scopes.length,
      selectedRecords: scopes.map((scope, index) => ({
        id: `thread-${index}`,
        deletedAt: null,
        inboxStatus: { scope, isUnread: false, event: null },
      })),
    },
  });

const getAvailableSubscriptionCommands = (
  ...subscriptions: (boolean | 'assignedToMe')[]
) =>
  getAvailableCommandMenuItemNames({
    commandMenuItemNames: SUBSCRIPTION_COMMAND_MENU_ITEM_NAMES,
    context: {
      numberOfSelectedRecords: subscriptions.length,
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
  });

const isNewChatPinned = (
  context: Parameters<typeof evaluateConditionalEvaluationExpression>[1],
) =>
  evaluateConditionalEvaluationExpression(
    STANDARD_COMMAND_MENU_ITEMS.newAiChat.conditionalPinnedExpression,
    {
      objectMetadataItem: { nameSingular: 'inboxThread' },
      pageType: 'INDEX_PAGE',
      isInSidePanel: false,
      isInSplitView: false,
      panePosition: null,
      numberOfSelectedRecords: 0,
      isSelectAll: false,
      ...context,
    },
  );

describe('AI chat inbox command menu items', () => {
  it('keeps New chat pinned on the Inbox index in either pane and during selection', () => {
    expect(isNewChatPinned({})).toBe(true);
    expect(
      isNewChatPinned({ isInSplitView: true, panePosition: 'first' }),
    ).toBe(true);
    expect(
      isNewChatPinned({ isInSplitView: true, panePosition: 'second' }),
    ).toBe(true);
    expect(isNewChatPinned({ numberOfSelectedRecords: 2 })).toBe(true);
    expect(isNewChatPinned({ isSelectAll: true })).toBe(true);
    expect(isNewChatPinned({ isInSidePanel: true })).toBe(false);
  });

  it('pins New chat on a thread only on a full page or in the first pane', () => {
    const thread = { pageType: 'RECORD_PAGE', numberOfSelectedRecords: 1 };
    const splitThread = { ...thread, isInSplitView: true };

    expect(isNewChatPinned(thread)).toBe(true);
    expect(isNewChatPinned({ ...splitThread, panePosition: 'first' })).toBe(
      true,
    );
    expect(isNewChatPinned({ ...splitThread, panePosition: 'second' })).toBe(
      false,
    );
    expect(isNewChatPinned({ ...thread, isInSidePanel: true })).toBe(false);
  });

  it('keeps New chat off other objects', () => {
    expect(
      isNewChatPinned({ objectMetadataItem: { nameSingular: 'person' } }),
    ).toBe(false);
  });

  it('offers nothing while the inbox feature flag is off', () => {
    const availableCommandMenuItemNames = getAvailableCommandMenuItemNames({
      commandMenuItemNames: AI_CHAT_COMMAND_MENU_ITEM_NAMES,
      context: {
        numberOfSelectedRecords: 1,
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
    });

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

  it('keeps done, reopen and unsnooze off select all', () => {
    const availableCommandMenuItemNames = getAvailableCommandMenuItemNames({
      commandMenuItemNames: AI_CHAT_COMMAND_MENU_ITEM_NAMES,
      context: {
        isSelectAll: true,
        currentView: { id: 'view-id', universalIdentifier: null },
        numberOfSelectedRecords: 40,
        selectedRecords: [],
        objectPermissions: { canUpdateObjectRecords: true },
      },
    });

    expect(availableCommandMenuItemNames).toEqual([
      'snoozeAiChat',
      'subscribeToAiChat',
      'unsubscribeFromAiChat',
      'markAiChatAsRead',
      'markAiChatAsUnread',
      'assignAiChat',
    ]);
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
