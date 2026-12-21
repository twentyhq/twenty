import { isNonEmptyString } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { GOOGLE_CHAT_ASSISTANT_FAILURE_TEXT } from 'src/logic-functions/constants/google-chat-assistant-failure-text';
import { GOOGLE_CHAT_ASSISTANT_HISTORY_TURN_LIMIT } from 'src/logic-functions/constants/google-chat-assistant-history-turn-limit';
import { GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS } from 'src/logic-functions/constants/google-chat-assistant-request-status';
import { type GoogleChatAssistantTurn } from 'src/logic-functions/types/google-chat-assistant-turn.type';

type GoogleChatAssistantHistoryNode = {
  status?: string | null;
  requestText?: { markdown?: string | null } | null;
  responseText?: { markdown?: string | null } | null;
};

const toGoogleChatAssistantTurn = (
  node: GoogleChatAssistantHistoryNode,
): GoogleChatAssistantTurn | undefined => {
  const requestText = node.requestText?.markdown;
  const responseText =
    node.status === GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS.FAILED
      ? GOOGLE_CHAT_ASSISTANT_FAILURE_TEXT
      : node.responseText?.markdown;

  if (!isNonEmptyString(requestText) || !isNonEmptyString(responseText)) {
    return undefined;
  }

  return { requestText, responseText };
};

export const findGoogleChatAssistantHistory = async ({
  client,
  googleChatSpaceName,
  workspaceMemberId,
}: {
  client: Pick<CoreApiClient, 'query'>;
  googleChatSpaceName: string;
  workspaceMemberId: string;
}): Promise<GoogleChatAssistantTurn[]> => {
  const queryResult = await client.query({
    googleChatAssistantRequests: {
      __args: {
        filter: {
          googleChatSpaceName: { eq: googleChatSpaceName },
          workspaceMemberId: { eq: workspaceMemberId },
          status: {
            in: [
              GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS.DONE,
              GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS.FAILED,
            ],
          },
        },
        orderBy: [{ createdAt: 'DescNullsLast' }],
        first: GOOGLE_CHAT_ASSISTANT_HISTORY_TURN_LIMIT,
      },
      edges: {
        node: {
          status: true,
          requestText: { markdown: true },
          responseText: { markdown: true },
        },
      },
    },
  });

  const nodes: GoogleChatAssistantHistoryNode[] = (
    queryResult.googleChatAssistantRequests?.edges ?? []
  ).map((edge: { node: GoogleChatAssistantHistoryNode }) => edge.node);

  return nodes.map(toGoogleChatAssistantTurn).filter(isDefined).reverse();
};
