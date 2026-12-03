// A campaign is sent either through a verified emailing domain or through
// the sender's own connected inbox.
export type CampaignSender =
  | { emailingDomainId: string; connectedAccountId?: never }
  | { connectedAccountId: string; emailingDomainId?: never };
