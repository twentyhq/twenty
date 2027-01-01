import { type BillingApplicationConnectedAccountOwnerWithName } from '@/settings/billing/types/BillingApplicationConnectedAccountOwnerWithName';
import { type ApplicationBillingPriceUnit } from '~/generated-metadata/graphql';

export type BillingApplicationRow = {
  id: string;
  applicationId?: string;
  applicationName?: string | null;
  applicationLogoUrl?: string | null;
  applicationPricePer?: ApplicationBillingPriceUnit | null;
  billedQuantity: number;
  freeQuantity: number;
  includedInPlanQuantity: number;
  unitAmount: number;
  connectedAccountOwners?: BillingApplicationConnectedAccountOwnerWithName[];
};
