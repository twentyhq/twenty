import { type SendInboxMessageToolCall } from '@/application/sendInboxMessageToolCallType';

type SendInboxMessageRecipients =
  | { workspaceMemberIds: string[]; inboxChannelUniversalIdentifier?: string }
  | { workspaceMemberIds?: string[]; inboxChannelUniversalIdentifier: string };

export type SendInboxMessageInput = SendInboxMessageRecipients & {
  threadKey: string;
  idempotencyKey: string;
  title: string;
  text: string;
  /** @deprecated Use `toolCalls` instead. */
  toolCall?: SendInboxMessageToolCall;
  toolCalls?: SendInboxMessageToolCall[];
};
