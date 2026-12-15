import { isNonEmptyString, isNumber } from '@sniptt/guards';
import { defineLogicFunction, type RoutePayload } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { INSTAGRAM_CHAT_OPTIONS_MAX_COUNT } from 'src/constants/instagram-chat-options-max-count.constant';
import { INSTAGRAM_CHAT_OPTIONS_PAGE_SIZE } from 'src/constants/instagram-chat-options-page-size.constant';
import { INSTAGRAM_SETTINGS_ROUTE_PATHS } from 'src/constants/instagram-settings-route-paths.constant';
import { INSTAGRAM_LIST_CHATS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { buildInstagramChatOptions } from 'src/logic-functions/utils/build-instagram-chat-options.util';
import { findOwnInstagramConnections } from 'src/logic-functions/utils/find-own-instagram-connections.util';
import { type InstagramChatOptionsPage } from 'src/types/instagram-chat-options-page.type';
import { listMostRecentUnipileChats } from 'src/unipile/utils/list-most-recent-unipile-chats.util';

const INSTAGRAM_LIST_CHATS_TIMEOUT_SECONDS = 30;

const INSTAGRAM_LIST_CHATS_DEADLINE_MARGIN_MILLISECONDS = 10 * 1000;

const getRequestedChatCount = (limit: unknown): number =>
  isNumber(limit) && Number.isInteger(limit) && limit > 0
    ? Math.min(limit, INSTAGRAM_CHAT_OPTIONS_MAX_COUNT)
    : INSTAGRAM_CHAT_OPTIONS_PAGE_SIZE;

export const instagramListChatsHandler = async (
  routePayload: Pick<RoutePayload<Record<string, unknown>>, 'body'>,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<InstagramChatOptionsPage> => {
  const { requestedConnection: connection } = await findOwnInstagramConnections({
    context,
    requestBody: routePayload.body,
  });
  const unipileAccountId = connection?.externalAccountId;

  if (!isDefined(connection) || !isNonEmptyString(unipileAccountId)) {
    throw new Error('Connect your Instagram account first.');
  }

  const limit = getRequestedChatCount(routePayload.body?.limit);
  const chats = await listMostRecentUnipileChats({
    accountId: unipileAccountId,
    limit,
    deadlineAtMs:
      Date.now() +
      INSTAGRAM_LIST_CHATS_TIMEOUT_SECONDS * 1000 -
      INSTAGRAM_LIST_CHATS_DEADLINE_MARGIN_MILLISECONDS,
  });

  return {
    chats: buildInstagramChatOptions(chats),
    hasMore: chats.length === limit && limit < INSTAGRAM_CHAT_OPTIONS_MAX_COUNT,
  };
};

export default defineLogicFunction({
  universalIdentifier: INSTAGRAM_LIST_CHATS_UNIVERSAL_IDENTIFIER,
  name: 'instagram-list-chats',
  description:
    'Lists the most recent Instagram conversations of one of the requesting member connections, for them to pick the ones to import.',
  timeoutSeconds: INSTAGRAM_LIST_CHATS_TIMEOUT_SECONDS,
  handler: instagramListChatsHandler,
  httpRouteTriggerSettings: {
    path: INSTAGRAM_SETTINGS_ROUTE_PATHS.listChats,
    httpMethod: 'POST',
    isAuthRequired: true,
  },
});
