import { type ApplicationBillingPriceUnit } from '~/generated-metadata/graphql';

export type ApplicationRegistrationPriceFormValues = {
  universalIdentifier: string | null;
  label: string;
  amount: string;
  per: ApplicationBillingPriceUnit | null;
};
