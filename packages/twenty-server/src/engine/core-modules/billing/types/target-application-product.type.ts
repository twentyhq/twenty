/* @license Enterprise */

import { type ApplicationBillingPrice } from 'twenty-shared/application';

import { type BillingPriceEntity } from 'src/engine/core-modules/billing/entities/billing-price.entity';

export type TargetApplicationProduct = {
  applicationUniversalIdentifier: string;
  applicationPriceUniversalIdentifier: string;
  applicationName: string;
  price: ApplicationBillingPrice;
  // Units the price is billed per, before any free unit; 1 for a price billed once per workspace
  unitCount: number;
  billingProduct: {
    stripeProductId: string;
    billingPrices: Pick<
      BillingPriceEntity,
      'stripePriceId' | 'interval' | 'active' | 'metadata'
    >[];
  };
};
