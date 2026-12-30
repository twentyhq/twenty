/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import type Stripe from 'stripe';

import { type BillingProductMetadata } from 'src/engine/core-modules/billing/types/billing-product-metadata.type';
import { type SubscriptionStripePrices } from 'src/engine/core-modules/billing/types/subscription-stripe-prices.type';
import { buildPhaseUpdateParamsOrThrow } from 'src/engine/core-modules/billing/utils/build-phase-update-params-or-throw.util';

export const buildSchedulePhasesUpdate = ({
  currentPhase,
  nextPhase,
  productMetadataByPriceId,
  toUpdateCurrentPrices,
  toUpdateNextPrices,
  subscriptionCurrentPeriodEnd,
}: {
  currentPhase: Stripe.SubscriptionScheduleUpdateParams.Phase;
  nextPhase: Stripe.SubscriptionScheduleUpdateParams.Phase | undefined;
  productMetadataByPriceId: Map<
    string,
    Pick<BillingProductMetadata, 'productKey' | 'seatType'>
  >;
  toUpdateCurrentPrices: SubscriptionStripePrices | undefined;
  toUpdateNextPrices: SubscriptionStripePrices;
  subscriptionCurrentPeriodEnd: number;
}): {
  toUpdateCurrentPhase: Stripe.SubscriptionScheduleUpdateParams.Phase;
  toUpdateNextPhase: Stripe.SubscriptionScheduleUpdateParams.Phase;
} => ({
  toUpdateCurrentPhase: isDefined(toUpdateCurrentPrices)
    ? buildPhaseUpdateParamsOrThrow({
        currentPhase,
        productMetadataByPriceId,
        toUpdatePrices: toUpdateCurrentPrices,
        endDate: subscriptionCurrentPeriodEnd,
        startDate: currentPhase.start_date,
      })
    : { ...currentPhase, end_date: subscriptionCurrentPeriodEnd },
  toUpdateNextPhase: buildPhaseUpdateParamsOrThrow({
    currentPhase: nextPhase ?? currentPhase,
    productMetadataByPriceId,
    toUpdatePrices: toUpdateNextPrices,
    startDate: subscriptionCurrentPeriodEnd,
    endDate: undefined,
  }),
});
