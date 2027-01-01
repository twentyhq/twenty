import { type ApplicationCategory } from 'twenty-shared/application';

export type BundledMcpServer = {
  registryName: string;
  universalIdentifier: string;
  version: string;
  name: string;
  label: string;
  author: string;
  description: string;
  aboutDescription: string | null;
  websiteUrl: string;
  logoUrl: string | null;
  url: string;
  categories: ApplicationCategory[];
};
