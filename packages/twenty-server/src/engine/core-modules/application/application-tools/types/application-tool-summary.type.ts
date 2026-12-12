import {
  type ApplicationBillingPrice,
  type RoleManifest,
  type RoleRecordsPermissionsManifest,
} from 'twenty-shared/application';
import { type IframeMediaPermission } from 'twenty-shared/types';

export type ApplicationToolSummary = {
  universalIdentifier: string;
  name: string;
  description?: string;
  author?: string;
  logoUrl?: string;
  version?: string;
  isReviewedByTwenty: boolean;
  hasMcpServers: boolean;
  role?: RoleManifest & { recordsPermissions: RoleRecordsPermissionsManifest };
  objects: { universalIdentifier: string; labelPlural: string }[];
  requestedCapabilities: string[];
  requestedIframeMediaPermissions: IframeMediaPermission[];
  billsCredits: boolean;
  billingPrices: (Pick<ApplicationBillingPrice, 'amountCents'> & {
    currency: NonNullable<ApplicationBillingPrice['currency']>;
    per: NonNullable<ApplicationBillingPrice['per']> | null;
  })[];
  pricingDescription?: string;
  variablesToConfigure: {
    key: string;
    label: string;
    isSecret: boolean;
    isRequired: boolean;
  }[];
  settingsUrl?: string;
};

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
};
