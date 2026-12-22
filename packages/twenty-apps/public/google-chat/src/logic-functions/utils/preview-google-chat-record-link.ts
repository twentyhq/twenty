import { isNonEmptyString } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { findGoogleChatLinkPreviewRecord } from 'src/logic-functions/data/find-google-chat-link-preview-record';
import { type GoogleChatReplyTarget } from 'src/logic-functions/types/google-chat-reply-target.type';
import { type GoogleChatSender } from 'src/logic-functions/types/google-chat-sender.type';
import { buildGoogleChatRecordCard } from 'src/logic-functions/utils/build-google-chat-record-card';
import { callGoogleChatApiOrThrow } from 'src/logic-functions/utils/call-google-chat-api-or-throw';
import { fetchWorkspaceBaseUrls } from 'src/logic-functions/utils/fetch-workspace-base-url';
import { getGoogleChatAccessTokenOrThrow } from 'src/logic-functions/utils/get-google-chat-access-token-or-throw';
import { getGoogleChatCredentialsOrThrow } from 'src/logic-functions/utils/get-google-chat-credentials-or-throw';
import { parseTwentyRecordLink } from 'src/logic-functions/utils/parse-twenty-record-link';
import { resolveGoogleChatSenderWorkspaceMemberId } from 'src/logic-functions/utils/resolve-google-chat-sender-workspace-member-id';

export const previewGoogleChatRecordLink = async ({
  client,
  sender,
  replyTarget,
  messageName,
  url,
}: {
  client: Pick<CoreApiClient, 'query' | 'mutation'>;
  sender: GoogleChatSender;
  replyTarget: GoogleChatReplyTarget;
  messageName: string;
  url: string;
}): Promise<boolean> => {
  const recordLink = parseTwentyRecordLink({
    workspaceBaseUrls: await fetchWorkspaceBaseUrls(),
    url,
  });

  if (
    !isDefined(recordLink) ||
    !isDefined(
      await resolveGoogleChatSenderWorkspaceMemberId({ client, sender }),
    )
  ) {
    return false;
  }

  const record = await findGoogleChatLinkPreviewRecord({
    client,
    recordLink,
  }).catch((error: unknown) => {
    console.warn('[google-chat] could not read a record to preview', error);

    return undefined;
  });
  const card = isDefined(record)
    ? buildGoogleChatRecordCard({ recordLink, record })
    : undefined;

  if (!isDefined(card)) {
    return false;
  }

  const { spaceName, threadName } = replyTarget;

  await callGoogleChatApiOrThrow({
    accessToken: await getGoogleChatAccessTokenOrThrow(
      getGoogleChatCredentialsOrThrow(),
    ),
    httpMethod: 'POST',
    path: `${spaceName}/messages`,
    query: {
      // Google returns the first card when an event is delivered twice
      requestId: messageName,
      ...(isNonEmptyString(threadName)
        ? { messageReplyOption: 'REPLY_MESSAGE_FALLBACK_TO_NEW_THREAD' }
        : {}),
    },
    body: {
      cardsV2: [card],
      ...(isNonEmptyString(threadName) ? { thread: { name: threadName } } : {}),
    },
  });

  return true;
};
