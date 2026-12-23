import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { type GoogleChatReply } from 'src/logic-functions/types/google-chat-reply.type';
import { commitGoogleChatStreamMessage } from 'src/logic-functions/utils/commit-google-chat-stream-message';
import { deleteGoogleChatStreamMessage } from 'src/logic-functions/utils/delete-google-chat-stream-message';
import { sendGoogleChatMessage } from 'src/logic-functions/utils/send-google-chat-message';
import { updateGoogleChatMessage } from 'src/logic-functions/utils/update-google-chat-message';

export const postGoogleChatReply = async ({
  accessToken,
  replyTarget,
  placeholderMessageName,
  streamMessage,
  text,
  deadlineAtMs,
}: GoogleChatReply & {
  text: string;
  deadlineAtMs?: number;
}): Promise<void> => {
  if (isDefined(streamMessage)) {
    try {
      await commitGoogleChatStreamMessage({
        accessToken,
        streamMessage,
        text,
        deadlineAtMs,
      });

      return;
    } catch (error) {
      console.warn(
        '[google-chat] could not commit the stream, sending a new message',
        error,
      );
      // Left alone, the stream would keep showing its status above the new message
      await deleteGoogleChatStreamMessage({
        accessToken,
        streamMessageName: streamMessage.name,
        deadlineAtMs,
      }).catch((deleteError: unknown) =>
        console.warn('[google-chat] could not discard the stream', deleteError),
      );
    }
  }

  if (isNonEmptyString(placeholderMessageName)) {
    try {
      await updateGoogleChatMessage({
        accessToken,
        messageName: placeholderMessageName,
        text,
        deadlineAtMs,
      });

      return;
    } catch (error) {
      console.warn(
        '[google-chat] could not replace the placeholder, sending a new message',
        error,
      );
    }
  }

  await sendGoogleChatMessage({ accessToken, replyTarget, text, deadlineAtMs });
};
