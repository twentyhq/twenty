import { GOOGLE_CHAT_STREAM_PROGRESS_TEXT_MAX_LENGTH } from 'src/logic-functions/constants/google-chat-stream-progress-text-max-length';
import { type GoogleChatStreamMessage } from 'src/logic-functions/types/google-chat-stream-message.type';
import { callGoogleChatApiBeforeDeadlineOrThrow } from 'src/logic-functions/utils/call-google-chat-api-before-deadline-or-throw';
import { toGoogleChatStreamMessageOrThrow } from 'src/logic-functions/utils/to-google-chat-stream-message-or-throw';

// Google Chat only streams a reply to a message, in a threaded space or a direct message
export const startGoogleChatStreamMessage = async ({
  accessToken,
  spaceName,
  referencedMessageName,
  progressText,
  deadlineAtMs,
}: {
  accessToken: string;
  spaceName: string;
  referencedMessageName: string;
  progressText: string;
  deadlineAtMs?: number;
}): Promise<GoogleChatStreamMessage> => {
  const path = `${spaceName}/streamMessages`;
  const { name, nextChunkToken } =
    await callGoogleChatApiBeforeDeadlineOrThrow<{
      name?: string;
      nextChunkToken?: string;
    }>({
      accessToken,
      httpMethod: 'POST',
      path,
      body: {
        referencedMessage: referencedMessageName,
        progressText: progressText.slice(
          0,
          GOOGLE_CHAT_STREAM_PROGRESS_TEXT_MAX_LENGTH,
        ),
        markupSyntax: 'MARKUP_SYNTAX_MARKDOWN',
      },
      deadlineAtMs,
    });

  return toGoogleChatStreamMessageOrThrow({
    operation: `POST ${path}`,
    name,
    nextChunkToken,
  });
};
