export type CampaignSender =
  | { emailingDomainId: string; connectedAccountId?: never }
  | { connectedAccountId: string; emailingDomainId?: never };
