import { type GoogleChatCredentials } from 'src/logic-functions/types/google-chat-credentials.type';
import { type GoogleChatReplyTarget } from 'src/logic-functions/types/google-chat-reply-target.type';
import { getGoogleChatAccessTokenOrThrow } from 'src/logic-functions/utils/get-google-chat-access-token-or-throw';
import { sendGoogleChatMessage } from 'src/logic-functions/utils/send-google-chat-message';

export const sendGoogleChatNotice = async ({
  credentials,
  replyTarget,
  text,
}: {
  credentials: GoogleChatCredentials;
  replyTarget: GoogleChatReplyTarget;
  text: string;
}): Promise<void> => {
  try {
    await sendGoogleChatMessage({
      accessToken: await getGoogleChatAccessTokenOrThrow(credentials),
      replyTarget,
      text,
    });
  } catch (error) {
    console.warn('[google-chat] could not send a notice', error);
  }
};
