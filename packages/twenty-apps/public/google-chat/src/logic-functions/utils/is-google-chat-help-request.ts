import { GOOGLE_CHAT_ASSISTANT_HELP_REQUESTS } from 'src/logic-functions/constants/google-chat-assistant-help-requests';

export const isGoogleChatHelpRequest = (text: string): boolean =>
  GOOGLE_CHAT_ASSISTANT_HELP_REQUESTS.includes(text.trim().toLowerCase());
