import { GOOGLE_CHAT_STREAM_PROGRESS_TEXT_MAX_LENGTH } from 'src/logic-functions/constants/google-chat-stream-progress-text-max-length';
import { type GoogleChatStreamMessage } from 'src/logic-functions/types/google-chat-stream-message.type';
import { callGoogleChatApiBeforeDeadlineOrThrow } from 'src/logic-functions/utils/call-google-chat-api-before-deadline-or-throw';
import { toGoogleChatStreamMessageOrThrow } from 'src/logic-functions/utils/to-google-chat-stream-message-or-throw';

export const updateGoogleChatStreamProgress = async ({
  accessToken,
  streamMessage,
  progressText,
  deadlineAtMs,
}: {
  accessToken: string;
  streamMessage: GoogleChatStreamMessage;
  progressText: string;
  deadlineAtMs?: number;
}): Promise<GoogleChatStreamMessage> => {
  const { nextChunkToken } = await callGoogleChatApiBeforeDeadlineOrThrow<{
    nextChunkToken?: string;
  }>({
    accessToken,
    httpMethod: 'PATCH',
    path: streamMessage.name,
    query: { updateMask: 'progressText' },
    body: {
      nextChunkToken: streamMessage.chunkToken,
      progressText: progressText.slice(
        0,
        GOOGLE_CHAT_STREAM_PROGRESS_TEXT_MAX_LENGTH,
      ),
    },
    deadlineAtMs,
  });

  return toGoogleChatStreamMessageOrThrow({
    operation: `PATCH ${streamMessage.name}`,
    name: streamMessage.name,
    nextChunkToken,
  });
};
