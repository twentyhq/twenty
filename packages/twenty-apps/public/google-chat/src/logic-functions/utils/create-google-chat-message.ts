import { isNonEmptyString } from '@sniptt/guards';

import { type GoogleChatReplyTarget } from 'src/logic-functions/types/google-chat-reply-target.type';
import { callGoogleChatApiBeforeDeadlineOrThrow } from 'src/logic-functions/utils/call-google-chat-api-before-deadline-or-throw';

export const createGoogleChatMessage = async ({
  accessToken,
  replyTarget,
  text,
  messageId,
  deadlineAtMs,
}: {
  accessToken: string;
  replyTarget: GoogleChatReplyTarget;
  text: string;
  messageId?: string;
  deadlineAtMs?: number;
}): Promise<{ name?: string; thread?: { name?: string } }> => {
  const { spaceName, threadName } = replyTarget;
  const isThreadReply = isNonEmptyString(threadName);

  return callGoogleChatApiBeforeDeadlineOrThrow({
    accessToken,
    httpMethod: 'POST',
    path: `${spaceName}/messages`,
    query: {
      ...(isThreadReply
        ? { messageReplyOption: 'REPLY_MESSAGE_FALLBACK_TO_NEW_THREAD' }
        : {}),
      ...(isNonEmptyString(messageId) ? { messageId } : {}),
    },
    body: {
      text,
      ...(isThreadReply ? { thread: { name: threadName } } : {}),
    },
    deadlineAtMs,
  });
};
