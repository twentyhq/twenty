import { isNonEmptyString } from '@sniptt/guards';

import { createGoogleChatMessage } from 'src/logic-functions/utils/create-google-chat-message';

export const sendGoogleChatMessage = async (
  message: Parameters<typeof createGoogleChatMessage>[0],
): Promise<string | undefined> => {
  const { name } = await createGoogleChatMessage(message);

  return isNonEmptyString(name) ? name : undefined;
};
