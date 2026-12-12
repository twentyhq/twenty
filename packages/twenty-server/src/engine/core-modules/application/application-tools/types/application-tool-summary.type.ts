import { type ApplicationProposal } from 'twenty-shared/ai';

export type ApplicationToolSummary = Omit<
  ApplicationProposal,
  'action' | 'variable'
>;

export type InstalledApplicationVariableSummary = {
  key: string;
  label: string;
  description?: string;
  isSecret: boolean;
  isRequired: boolean;
  isSet: boolean;
  isPerUser: boolean;
  // Secret values never reach the model
  value?: string;
};

export type InstalledApplicationSummary = ApplicationToolSummary & {
  id: string;
  canBeUninstalled: boolean;
  isConfigured: boolean;
  variables: InstalledApplicationVariableSummary[];
};
