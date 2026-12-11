import { type GoogleChatCredentials } from 'src/logic-functions/types/google-chat-credentials.type';

export type GoogleChatCredentialsResult =
  | { success: true; credentials: GoogleChatCredentials }
  | { success: false; error: string };
