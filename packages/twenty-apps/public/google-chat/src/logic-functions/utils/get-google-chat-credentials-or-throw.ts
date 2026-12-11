import { type GoogleChatCredentials } from 'src/logic-functions/types/google-chat-credentials.type';
import { getGoogleChatCredentials } from 'src/logic-functions/utils/get-google-chat-credentials';

export const getGoogleChatCredentialsOrThrow = (): GoogleChatCredentials => {
  const credentialsResult = getGoogleChatCredentials();

  if (!credentialsResult.success) {
    throw new Error(credentialsResult.error);
  }

  return credentialsResult.credentials;
};
