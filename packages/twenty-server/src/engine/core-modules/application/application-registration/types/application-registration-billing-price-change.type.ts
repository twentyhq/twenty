import { type CreateApplicationRegistrationBillingPriceInput } from 'src/engine/core-modules/application/application-registration/dtos/create-application-registration-billing-price.input';

type BillingPriceFields = Pick<
  CreateApplicationRegistrationBillingPriceInput,
  'label' | 'amountCents' | 'per' | 'freeQuantity'
>;

export type ApplicationRegistrationBillingPriceChange =
  | { type: 'create'; billingPrice: BillingPriceFields }
  | {
      type: 'update';
      universalIdentifier: string;
      billingPrice: BillingPriceFields;
    }
  | { type: 'delete'; universalIdentifier: string };
