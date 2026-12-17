import { isNonEmptyString, isNumber } from '@sniptt/guards';
import { defineLogicFunction, type RoutePayload } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import {
  MESSENGER_CHAT_OPTIONS_MAX_COUNT,
  MESSENGER_CHAT_OPTIONS_PAGE_SIZE,
  MESSENGER_SETTINGS_ROUTE_PATHS,
} from 'src/constants/messenger-settings.constant';
import { MESSENGER_LIST_CHATS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { buildMessengerChatOptions } from 'src/logic-functions/utils/build-messenger-chat-options.util';
import { findOwnMessengerConnections } from 'src/logic-functions/utils/find-own-messenger-connections.util';
import { type MessengerChatOptionsPage } from 'src/types/messenger-chat-options-page.type';
import { listMostRecentUnipileChats } from 'src/unipile/utils/list-most-recent-unipile-chats.util';

const MESSENGER_LIST_CHATS_TIMEOUT_SECONDS = 90;

const MESSENGER_LIST_CHATS_DEADLINE_MARGIN_MILLISECONDS = 10 * 1000;

const getRequestedChatCount = (limit: unknown): number =>
  isNumber(limit) && Number.isInteger(limit) && limit > 0
    ? Math.min(limit, MESSENGER_CHAT_OPTIONS_MAX_COUNT)
    : MESSENGER_CHAT_OPTIONS_PAGE_SIZE;

export const messengerListChatsHandler = async (
  routePayload: Pick<RoutePayload<Record<string, unknown>>, 'body'>,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<MessengerChatOptionsPage> => {
  const { requestedConnection: connection } = await findOwnMessengerConnections(
    {
      context,
      requestBody: routePayload.body,
    },
  );
  const unipileAccountId = connection?.externalAccountId;

  if (!isDefined(connection) || !isNonEmptyString(unipileAccountId)) {
    throw new Error('Connect your Messenger account first.');
  }

  const limit = getRequestedChatCount(routePayload.body?.limit);
  const chats = await listMostRecentUnipileChats({
    accountId: unipileAccountId,
    limit,
    deadlineAtMs:
      Date.now() +
      MESSENGER_LIST_CHATS_TIMEOUT_SECONDS * 1000 -
      MESSENGER_LIST_CHATS_DEADLINE_MARGIN_MILLISECONDS,
  });

  return {
    chats: buildMessengerChatOptions(chats),
    hasMore: chats.length === limit && limit < MESSENGER_CHAT_OPTIONS_MAX_COUNT,
  };
};

export default defineLogicFunction({
  universalIdentifier: MESSENGER_LIST_CHATS_UNIVERSAL_IDENTIFIER,
  name: 'messenger-list-chats',
  description:
    'Lists the most recent Messenger conversations of one of the requesting member connections, for them to pick the ones to import.',
  timeoutSeconds: MESSENGER_LIST_CHATS_TIMEOUT_SECONDS,
  handler: messengerListChatsHandler,
  httpRouteTriggerSettings: {
    path: MESSENGER_SETTINGS_ROUTE_PATHS.listChats,
    httpMethod: 'POST',
    isAuthRequired: true,
  },
});
