import { type ApplicationCategory } from 'twenty-shared/application';

export type MarketplaceConnectListing = {
  universalIdentifier: string;
  name: string;
  description: string;
  aboutDescription: string;
  author: string;
  categories: ApplicationCategory[];
  logoPath: string;
  coverImagePath: string;
  websiteUrl: string;
  connectUrl: string;
};
