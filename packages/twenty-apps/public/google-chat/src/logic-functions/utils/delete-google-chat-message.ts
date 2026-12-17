import { callGoogleChatApiBeforeDeadlineOrThrow } from 'src/logic-functions/utils/call-google-chat-api-before-deadline-or-throw';

export const deleteGoogleChatMessage = async ({
  accessToken,
  messageName,
}: {
  accessToken: string;
  messageName: string;
}): Promise<void> => {
  await callGoogleChatApiBeforeDeadlineOrThrow({
    accessToken,
    httpMethod: 'DELETE',
    path: messageName,
    deadlineAtMs: undefined,
  });
};
