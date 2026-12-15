import { GOOGLE_CHAT_CONNECT_COMMAND } from 'src/logic-functions/constants/google-chat-connect-command';

const CONNECT_MESSAGE_PATTERN = new RegExp(
  `^/?${GOOGLE_CHAT_CONNECT_COMMAND}\\s+([a-z0-9]{4}(?:-[a-z0-9]{4}){2})$`,
  'i',
);

export const parseGoogleChatConnectCode = (text: string): string | undefined =>
  CONNECT_MESSAGE_PATTERN.exec(text.trim())?.[1]?.toUpperCase();
