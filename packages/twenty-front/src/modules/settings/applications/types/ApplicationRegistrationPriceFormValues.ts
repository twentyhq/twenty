import { type ApplicationBillingPriceUnit } from '~/generated-metadata/graphql';

export type ApplicationRegistrationPriceFormValues = {
  label: string;
  amount: string;
  per: ApplicationBillingPriceUnit | null;
  freeQuantity: string;
};
