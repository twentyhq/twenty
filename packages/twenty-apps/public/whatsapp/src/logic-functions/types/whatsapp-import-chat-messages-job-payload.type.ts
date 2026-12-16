import { type WhatsappCounterpart } from 'src/logic-functions/types/whatsapp-counterpart.type';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';
import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';

export type WhatsappImportChatMessagesJobPayload = {
  connectedAccountId: string;
  runId: string;
  chat: UnipileChat;
  counterparts: WhatsappCounterpart[];
  personIdByHandle: Record<string, string>;
  pageIndex: number;
  cursor?: string;
  offset?: number;
  oldestMessage?: Pick<UnipileMessage, 'timestamp'>;
  repeatedPageCount?: number;
  hasImportedMessages?: boolean;
  attempt?: number;
};
