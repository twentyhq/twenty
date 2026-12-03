// A WHERE condition on the messageCampaign table, with $1-style parameters.
export type CampaignProbe = {
  condition: string;
  parameters: unknown[];
};
