import { isNonEmptyString } from '@sniptt/guards';

import { type GoogleChatReply } from 'src/logic-functions/types/google-chat-reply.type';
import { sendGoogleChatMessage } from 'src/logic-functions/utils/send-google-chat-message';
import { updateGoogleChatMessage } from 'src/logic-functions/utils/update-google-chat-message';

export const postGoogleChatReply = async ({
  accessToken,
  replyTarget,
  placeholderMessageName,
  text,
  deadlineAtMs,
}: GoogleChatReply & {
  text: string;
  deadlineAtMs?: number;
}): Promise<void> => {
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
