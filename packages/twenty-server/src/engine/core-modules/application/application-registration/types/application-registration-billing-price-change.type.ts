import { type ApplicationBillingPriceInput } from 'src/engine/core-modules/application/application-registration/dtos/application-billing-price.input';

type BillingPriceFields = Pick<
  ApplicationBillingPriceInput,
  'label' | 'amountCents' | 'per' | 'freeQuantity' | 'trialPeriodDays'
>;

export type ApplicationRegistrationBillingPriceChange =
  | { type: 'create'; billingPrice: BillingPriceFields }
  | {
      type: 'update';
      universalIdentifier: string;
      billingPrice: BillingPriceFields;
    }
  | { type: 'delete'; universalIdentifier: string };
