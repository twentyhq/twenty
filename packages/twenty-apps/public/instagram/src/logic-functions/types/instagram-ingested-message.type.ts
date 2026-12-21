export type InstagramIngestedMessage = {
  externalId: string;
  messageId: string;
  messageThreadId: string;
  senderHandle: string;
  senderPersonId?: string;
  receivedAt: Date;
};
