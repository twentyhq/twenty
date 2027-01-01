import { type GoogleChatStreamMessage } from 'src/logic-functions/types/google-chat-stream-message.type';
import { callGoogleChatApiBeforeDeadlineOrThrow } from 'src/logic-functions/utils/call-google-chat-api-before-deadline-or-throw';

export const commitGoogleChatStreamMessage = async ({
  accessToken,
  streamMessage,
  text,
  deadlineAtMs,
}: {
  accessToken: string;
  streamMessage: GoogleChatStreamMessage;
  text: string;
  deadlineAtMs?: number;
}): Promise<void> => {
  await callGoogleChatApiBeforeDeadlineOrThrow({
    accessToken,
    httpMethod: 'POST',
    path: `${streamMessage.name}:commit`,
    body: {
      chunkToken: streamMessage.chunkToken,
      streamContentChunks: [{ text }],
    },
    deadlineAtMs,
  });
};
