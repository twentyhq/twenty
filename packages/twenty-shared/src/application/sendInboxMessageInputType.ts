import { type SendInboxMessageToolCall } from '@/application/sendInboxMessageToolCallType';

// Name members, a channel, or both: a conversation needs somewhere to be read
export type SendInboxMessageInput = {
  workspaceMemberIds?: string[];
  inboxChannelUniversalIdentifier?: string;
  threadKey: string;
  idempotencyKey: string;
  title: string;
  text: string;
  /** @deprecated Use `toolCalls` instead. */
  toolCall?: SendInboxMessageToolCall;
  toolCalls?: SendInboxMessageToolCall[];
};
