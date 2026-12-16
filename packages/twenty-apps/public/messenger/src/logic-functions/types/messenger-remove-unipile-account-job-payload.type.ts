export type MessengerRemoveUnipileAccountJobPayload = {
  unipileAccountId: string;
  // Absent from the jobs queued before they were added
  connectedAccountId?: string;
  disconnectedAt?: string;
  attempt?: number;
};
