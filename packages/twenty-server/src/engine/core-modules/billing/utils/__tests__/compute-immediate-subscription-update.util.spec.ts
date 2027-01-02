/* @license Enterprise */

import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { SubscriptionInterval } from 'src/engine/core-modules/billing/enums/billing-subscription-interval.enum';
import { SubscriptionUpdateType } from 'src/engine/core-modules/billing/types/billing-subscription-update.type';
import { computeImmediateSubscriptionUpdate } from 'src/engine/core-modules/billing/utils/compute-immediate-subscription-update.util';

const subscriptionUpdate = {
  type: SubscriptionUpdateType.INTERVAL,
  newInterval: SubscriptionInterval.Year,
} as const;

const currentPrices = {
  seatItems: [
    {
      productKey: BillingProductKey.FULL_SEAT as const,
      stripePriceId: 'price_base_year',
      quantity: 3,
    },
  ],
  resourceCreditPriceId: 'price_credit_year',
  applicationItems: [],
};

describe('computeImmediateSubscriptionUpdate', () => {
  it('returns undefined when prices and seats are unchanged', () => {
    expect(
      computeImmediateSubscriptionUpdate({
        subscriptionUpdate,
        currentPrices,
        toUpdatePrices: currentPrices,
      }),
    ).toBeUndefined();
  });

  it('returns the requested update when the base price changes', () => {
    expect(
      computeImmediateSubscriptionUpdate({
        subscriptionUpdate,
        currentPrices,
        toUpdatePrices: {
          ...currentPrices,
          seatItems: [
            {
              productKey: BillingProductKey.FULL_SEAT as const,
              stripePriceId: 'price_base_month',
              quantity: 3,
            },
          ],
        },
      }),
    ).toBe(subscriptionUpdate);
  });

  it('returns the requested update when the resource credit price changes', () => {
    expect(
      computeImmediateSubscriptionUpdate({
        subscriptionUpdate,
        currentPrices,
        toUpdatePrices: {
          ...currentPrices,
          resourceCreditPriceId: 'price_credit_month',
        },
      }),
    ).toBe(subscriptionUpdate);
  });

  it('returns a quantities update when only the seat count changes', () => {
    expect(
      computeImmediateSubscriptionUpdate({
        subscriptionUpdate,
        currentPrices,
        toUpdatePrices: {
          ...currentPrices,
          seatItems: [
            {
              productKey: BillingProductKey.FULL_SEAT as const,
              stripePriceId: 'price_base_year',
              quantity: 4,
            },
          ],
        },
      }),
    ).toEqual({ type: SubscriptionUpdateType.QUANTITIES, newSeats: 4 });
  });

  it('returns a quantities update when only the suspended seat count changes', () => {
    expect(
      computeImmediateSubscriptionUpdate({
        subscriptionUpdate,
        currentPrices,
        toUpdatePrices: {
          ...currentPrices,
          seatItems: [
            ...currentPrices.seatItems,
            {
              productKey: BillingProductKey.SUSPENDED_SEAT as const,
              stripePriceId: 'price_suspended_year',
              quantity: 1,
            },
          ],
        },
      }),
    ).toEqual({ type: SubscriptionUpdateType.QUANTITIES, newSeats: 3 });
  });

  it('returns a quantities update when only the application items change', () => {
    expect(
      computeImmediateSubscriptionUpdate({
        subscriptionUpdate,
        currentPrices,
        toUpdatePrices: {
          ...currentPrices,
          applicationItems: [
            {
              stripeProductId: 'prod_application',
              stripePriceId: 'price_application_year',
              quantity: 1,
            },
          ],
        },
      }),
    ).toEqual({ type: SubscriptionUpdateType.QUANTITIES, newSeats: 3 });
  });

  it('keeps an applications update when only the application items change', () => {
    expect(
      computeImmediateSubscriptionUpdate({
        subscriptionUpdate: { type: SubscriptionUpdateType.APPLICATIONS },
        currentPrices,
        toUpdatePrices: {
          ...currentPrices,
          applicationItems: [
            {
              stripeProductId: 'prod_application',
              stripePriceId: 'price_application_year',
              quantity: 1,
            },
          ],
        },
      }),
    ).toEqual({ type: SubscriptionUpdateType.APPLICATIONS });
  });

  it('returns the requested update when a price and the seat count both change', () => {
    expect(
      computeImmediateSubscriptionUpdate({
        subscriptionUpdate,
        currentPrices,
        toUpdatePrices: {
          ...currentPrices,
          seatItems: [
            {
              productKey: BillingProductKey.FULL_SEAT as const,
              stripePriceId: 'price_base_month',
              quantity: 4,
            },
          ],
        },
      }),
    ).toBe(subscriptionUpdate);
  });
});
