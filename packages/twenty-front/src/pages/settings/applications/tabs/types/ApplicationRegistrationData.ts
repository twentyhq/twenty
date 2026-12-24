import type {
  ApplicationBillingOperationAmount,
  ApplicationBillingPrice,
  ApplicationRegistrationSourceType,
} from '~/generated-metadata/graphql';

export type ApplicationRegistrationData = {
  id: string;
  name: string;
  description?: string | null;
  universalIdentifier: string;
  sourceType: ApplicationRegistrationSourceType;
  sourcePackage?: string | null;
  isListed: boolean;
  oAuthClientId: string;
  oAuthScopes?: string[] | null;
  oAuthRedirectUris?: string[] | null;
  billingOperationAmounts?: Pick<
    ApplicationBillingOperationAmount,
    'operation' | 'label' | 'creditsPerUnitMicro' | 'status'
  >[];
  billingPrices?: Pick<
    ApplicationBillingPrice,
    | 'universalIdentifier'
    | 'label'
    | 'amountCents'
    | 'currency'
    | 'per'
    | 'freeQuantity'
  >[];
};
