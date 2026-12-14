export type WhatsappIngestedMessage = {
  externalId: string;
  messageId: string;
  messageThreadId: string;
  senderHandle: string;
  senderPersonId?: string;
  receivedAt: Date;
};
