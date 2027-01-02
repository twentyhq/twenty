/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import type Stripe from 'stripe';

import {
  BillingException,
  BillingExceptionCode,
} from 'src/engine/core-modules/billing/billing.exception';
import { SUSPENDED_SEAT_PRICE_RATIO } from 'src/engine/core-modules/billing/constants/suspended-seat-price-ratio.constant';

type FullSeatStripePrice = Pick<
  Stripe.Price,
  'id' | 'currency' | 'unit_amount_decimal'
> & {
  recurring: Pick<Stripe.Price.Recurring, 'interval' | 'interval_count'> | null;
  tax_behavior?: Stripe.Price['tax_behavior'];
  currency_options?: Record<
    string,
    Pick<Stripe.Price.CurrencyOptions, 'unit_amount_decimal' | 'tax_behavior'>
  >;
};

export const buildSuspendedSeatStripePriceParamsOrThrow = ({
  stripeProductId,
  fullSeatPrice,
}: {
  stripeProductId: string;
  fullSeatPrice: FullSeatStripePrice;
}): Stripe.PriceCreateParams => {
  const { id, currency, recurring } = fullSeatPrice;

  const buildAmountParams = ({
    unit_amount_decimal: unitAmountDecimal,
    tax_behavior: taxBehavior,
  }: Pick<FullSeatStripePrice, 'unit_amount_decimal' | 'tax_behavior'>) => {
    if (!isDefined(unitAmountDecimal)) {
      throw new BillingException(
        `Full seat price ${id} has no unit amount to derive a suspended seat price from`,
        BillingExceptionCode.BILLING_PRICE_INVALID,
      );
    }

    return {
      unit_amount_decimal: String(
        Number(unitAmountDecimal) * SUSPENDED_SEAT_PRICE_RATIO,
      ),
      ...(isDefined(taxBehavior) && { tax_behavior: taxBehavior }),
    };
  };

  if (!isDefined(recurring)) {
    throw new BillingException(
      `Full seat price ${id} is not recurring`,
      BillingExceptionCode.BILLING_PRICE_INVALID,
    );
  }

  const otherCurrencyOptions = Object.entries(
    fullSeatPrice.currency_options ?? {},
  ).filter(([optionCurrency]) => optionCurrency !== currency);

  return {
    product: stripeProductId,
    currency,
    ...buildAmountParams(fullSeatPrice),
    recurring: {
      interval: recurring.interval,
      interval_count: recurring.interval_count,
    },
    ...(otherCurrencyOptions.length > 0 && {
      currency_options: Object.fromEntries(
        otherCurrencyOptions.map(([optionCurrency, currencyOption]) => [
          optionCurrency,
          buildAmountParams(currencyOption),
        ]),
      ),
    }),
    metadata: { fullSeatPriceId: id },
  };
};
