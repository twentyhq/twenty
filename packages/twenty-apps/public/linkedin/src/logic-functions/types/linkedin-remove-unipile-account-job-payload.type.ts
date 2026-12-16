export type LinkedinRemoveUnipileAccountJobPayload = {
  unipileAccountId: string;
  // Absent from the jobs queued before it was added
  connectedAccountId?: string;
  attempt?: number;
};
