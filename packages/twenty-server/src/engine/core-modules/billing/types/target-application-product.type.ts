/* @license Enterprise */

import { type ApplicationBillingPrice } from 'twenty-shared/application';

import { type BillingPriceEntity } from 'src/engine/core-modules/billing/entities/billing-price.entity';

export type TargetApplicationProduct = {
  applicationUniversalIdentifier: string;
  applicationPriceUniversalIdentifier: string;
  applicationName: string;
  price: ApplicationBillingPrice;
  billingProduct: {
    stripeProductId: string;
    billingPrices: Pick<
      BillingPriceEntity,
      'stripePriceId' | 'interval' | 'active' | 'metadata'
    >[];
  };
  quantity: number;
};
