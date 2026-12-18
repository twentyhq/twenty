import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';

export type TelegramImportChatContactsJobPayload = {
  connectedAccountId: string;
  runId: string;
  chat: UnipileChat;
  attempt?: number;
};
