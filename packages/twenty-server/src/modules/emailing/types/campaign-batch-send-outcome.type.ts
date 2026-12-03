export type CampaignBatchSendOutcome = {
  entries: {
    recipientIndex: number;
    messageId: string | null;
    headerMessageId: string | null;
    // Set by senders that place the message in a provider thread, so replies
    // imported from that thread land on the campaign message.
    threadExternalId?: string | null;
    errorMessage: string | null;
  }[];
  suppressedRecipientIndexes: number[];
};
