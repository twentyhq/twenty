import { createContext } from 'react';

type CampaignEmailBodyContextValue = {
  campaignId: string;
  body: string;
};

// Lets the variable picker read the campaign and its HTML body when no rich editor is mounted
export const CampaignEmailBodyContext =
  createContext<CampaignEmailBodyContextValue | null>(null);
