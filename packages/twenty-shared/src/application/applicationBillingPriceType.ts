import { type ApplicationBillingPricePlanTerms } from '@/application/applicationBillingPricePlanTermsType';
import { type APPLICATION_BILLING_PRICE_CURRENCIES } from '@/application/constants/ApplicationBillingPriceCurrencies';
import { type APPLICATION_BILLING_PRICE_PERIODS } from '@/application/constants/ApplicationBillingPricePeriods';
import { type APPLICATION_BILLING_PRICE_TYPES } from '@/application/constants/ApplicationBillingPriceTypes';
import { type APPLICATION_BILLING_PRICE_UNITS } from '@/application/constants/ApplicationBillingPriceUnits';

export type ApplicationBillingPrice = {
  universalIdentifier: string;
  label: string;
  description?: string;
  type: (typeof APPLICATION_BILLING_PRICE_TYPES)[number];
  billingPeriod: (typeof APPLICATION_BILLING_PRICE_PERIODS)[number];
  amountCents: number;
  currency?: (typeof APPLICATION_BILLING_PRICE_CURRENCIES)[number];
  per?: (typeof APPLICATION_BILLING_PRICE_UNITS)[number];
  // Terms are set on the registration only: the server drops them from a manifest
  freeQuantity?: number;
  // Keyed by the plan key of the server that bills the price; a plan without an entry bills the fields above
  planOverrides?: Record<string, ApplicationBillingPricePlanTerms>;
};
