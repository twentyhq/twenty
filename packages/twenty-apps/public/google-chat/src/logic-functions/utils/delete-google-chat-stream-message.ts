import { callGoogleChatApiBeforeDeadlineOrThrow } from 'src/logic-functions/utils/call-google-chat-api-before-deadline-or-throw';

export const deleteGoogleChatStreamMessage = async ({
  accessToken,
  streamMessageName,
  deadlineAtMs,
}: {
  accessToken: string;
  streamMessageName: string;
  deadlineAtMs?: number;
}): Promise<void> => {
  await callGoogleChatApiBeforeDeadlineOrThrow({
    accessToken,
    httpMethod: 'DELETE',
    path: streamMessageName,
    deadlineAtMs,
  });
};
