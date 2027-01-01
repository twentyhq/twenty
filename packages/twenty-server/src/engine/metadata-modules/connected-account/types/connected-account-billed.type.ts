export type ConnectedAccountBilledEvent = {
  connectedAccountId: string;
  applicationId: string;
  handle: string;
  userWorkspaceId: string;
  connectionProviderDisplayName: string;
  billedAt: string;
  billedPriceUniversalIdentifiers: string[];
};
