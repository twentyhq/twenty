import { callGoogleChatApiBeforeDeadlineOrThrow } from 'src/logic-functions/utils/call-google-chat-api-before-deadline-or-throw';

export const updateGoogleChatMessage = async ({
  accessToken,
  messageName,
  text,
  deadlineAtMs,
}: {
  accessToken: string;
  messageName: string;
  text: string;
  deadlineAtMs?: number;
}): Promise<void> => {
  await callGoogleChatApiBeforeDeadlineOrThrow({
    accessToken,
    httpMethod: 'PATCH',
    path: messageName,
    query: { updateMask: 'text' },
    body: { text },
    deadlineAtMs,
  });
};
