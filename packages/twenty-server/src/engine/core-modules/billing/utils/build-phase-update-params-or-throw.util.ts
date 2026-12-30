/* @license Enterprise */

import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import type Stripe from 'stripe';

import {
  BillingException,
  BillingExceptionCode,
} from 'src/engine/core-modules/billing/billing.exception';
import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { type BillingProductMetadata } from 'src/engine/core-modules/billing/types/billing-product-metadata.type';
import { type SubscriptionStripePrices } from 'src/engine/core-modules/billing/types/subscription-stripe-prices.type';
import { isFullSeatProduct } from 'src/engine/core-modules/billing/utils/is-full-seat-product.util';
import { resolveManagedItemPrice } from 'src/engine/core-modules/billing/utils/resolve-managed-item-price.util';

export const buildPhaseUpdateParamsOrThrow = ({
  currentPhase,
  productMetadataByPriceId,
  toUpdatePrices,
  startDate,
  endDate,
}: {
  currentPhase: Stripe.SubscriptionScheduleUpdateParams.Phase;
  productMetadataByPriceId: Map<
    string,
    Pick<BillingProductMetadata, 'productKey' | 'seatType'>
  >;
  toUpdatePrices: SubscriptionStripePrices;
  startDate: Stripe.SubscriptionScheduleUpdateParams.Phase['start_date'];
  endDate: number | undefined;
}): Stripe.SubscriptionScheduleUpdateParams.Phase => {
  const currentItems = currentPhase.items ?? [];

  const getProductMetadata = (price: string | undefined) =>
    isDefined(price) ? productMetadataByPriceId.get(price) : undefined;

  const resolvedProductMetadata = currentItems.map(({ price }) =>
    getProductMetadata(price),
  );

  const assertPhaseHolds = (isHeld: boolean, label: string) => {
    if (isHeld) {
      return;
    }

    throw new BillingException(
      `Subscription schedule phase has no ${label} item`,
      BillingExceptionCode.BILLING_SUBSCRIPTION_INVALID,
      {
        userFriendlyMessage: msg`Your billing subscription is corrupted. Please contact support.`,
      },
    );
  };

  assertPhaseHolds(
    resolvedProductMetadata.some(isFullSeatProduct),
    'base product',
  );
  assertPhaseHolds(
    resolvedProductMetadata.some(
      (metadata) => metadata?.productKey === BillingProductKey.RESOURCE_CREDIT,
    ),
    'resource credit',
  );

  return {
    start_date: startDate,
    ...(isDefined(endDate) ? { end_date: endDate } : {}),
    proration_behavior: 'none',
    items: [
      ...currentItems.flatMap((item, index) => {
        if (
          resolvedProductMetadata[index]?.productKey ===
          BillingProductKey.APPLICATION
        ) {
          return [];
        }

        return [
          resolveManagedItemPrice({
            productMetadata: resolvedProductMetadata[index],
            toUpdatePrices,
          }) ?? item,
        ];
      }),
      ...toUpdatePrices.applicationItems.map(({ stripePriceId, quantity }) => ({
        price: stripePriceId,
        quantity,
      })),
    ],
  };
};
