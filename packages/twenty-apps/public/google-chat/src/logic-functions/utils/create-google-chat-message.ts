import { isNonEmptyString } from '@sniptt/guards';

import { type GoogleChatRecordCard } from 'src/logic-functions/types/google-chat-record-card.type';
import { type GoogleChatReplyTarget } from 'src/logic-functions/types/google-chat-reply-target.type';
import { callGoogleChatApiBeforeDeadlineOrThrow } from 'src/logic-functions/utils/call-google-chat-api-before-deadline-or-throw';

export const createGoogleChatMessage = async ({
  accessToken,
  replyTarget,
  deadlineAtMs,
  requestId,
  ...content
}: {
  accessToken: string;
  replyTarget: GoogleChatReplyTarget;
  deadlineAtMs?: number;
  requestId?: string;
} & ({ text: string } | { cardsV2: GoogleChatRecordCard[] })): Promise<{
  name?: string;
  thread?: { name?: string };
}> => {
  const { spaceName, threadName } = replyTarget;
  const isThreadReply = isNonEmptyString(threadName);

  return callGoogleChatApiBeforeDeadlineOrThrow({
    accessToken,
    httpMethod: 'POST',
    path: `${spaceName}/messages`,
    query: {
      ...(isNonEmptyString(requestId) ? { requestId } : {}),
      ...(isThreadReply
        ? { messageReplyOption: 'REPLY_MESSAGE_FALLBACK_TO_NEW_THREAD' }
        : {}),
    },
    body: {
      ...content,
      ...(isThreadReply ? { thread: { name: threadName } } : {}),
    },
    deadlineAtMs,
  });
};
