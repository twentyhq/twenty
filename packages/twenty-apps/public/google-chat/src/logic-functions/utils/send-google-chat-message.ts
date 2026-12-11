import { isNonEmptyString } from '@sniptt/guards';

import { type GoogleChatReplyTarget } from 'src/logic-functions/types/google-chat-reply-target.type';
import { callGoogleChatApiBeforeDeadlineOrThrow } from 'src/logic-functions/utils/call-google-chat-api-before-deadline-or-throw';

export const sendGoogleChatMessage = async ({
  accessToken,
  replyTarget,
  text,
  deadlineAtMs,
}: {
  accessToken: string;
  replyTarget: GoogleChatReplyTarget;
  text: string;
  deadlineAtMs?: number;
}): Promise<string | undefined> => {
  const { spaceName, threadName } = replyTarget;
  const isThreadReply = isNonEmptyString(threadName);

  const message = await callGoogleChatApiBeforeDeadlineOrThrow<{
    name?: string;
  }>({
    accessToken,
    httpMethod: 'POST',
    path: `${spaceName}/messages`,
    query: isThreadReply
      ? { messageReplyOption: 'REPLY_MESSAGE_FALLBACK_TO_NEW_THREAD' }
      : undefined,
    body: {
      text,
      ...(isThreadReply ? { thread: { name: threadName } } : {}),
    },
    deadlineAtMs,
  });

  return isNonEmptyString(message.name) ? message.name : undefined;
};
