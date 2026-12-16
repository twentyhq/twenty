import { type ApplicationProposal } from 'twenty-shared/ai';
import { type ApprovedPermissions } from 'twenty-shared/application';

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
  isPerUser: boolean;
  // Each member sets their own value of a personal setting, so it has no status here
  isSet?: boolean;
  // Secret values never reach the model
  value?: string;
};

export type InstalledApplicationSummary = ApplicationToolSummary & {
  id: string;
  canBeUninstalled: boolean;
  isConfigured: boolean;
  variables: InstalledApplicationVariableSummary[];
  pendingPermissions?: ApprovedPermissions;
};
