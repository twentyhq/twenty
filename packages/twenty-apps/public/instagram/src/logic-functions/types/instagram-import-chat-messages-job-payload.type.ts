import { type InstagramCounterpart } from 'src/logic-functions/types/instagram-counterpart.type';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';
import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';

export type InstagramImportChatMessagesJobPayload = {
  connectedAccountId: string;
  runId: string;
  chat: UnipileChat;
  counterparts: InstagramCounterpart[];
  personIdByHandle: Record<string, string>;
  pageIndex: number;
  cursor?: string;
  offset?: number;
  oldestMessage?: Pick<UnipileMessage, 'timestamp'>;
  repeatedPageCount?: number;
  hasImportedMessages?: boolean;
  attempt?: number;
};
