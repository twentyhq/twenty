import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';

export type MessengerImportChatContactsJobPayload = {
  connectedAccountId: string;
  runId: string;
  chat: UnipileChat;
  attempt?: number;
};
