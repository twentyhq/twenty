/* @license Enterprise */

import { buildSuspendedSeatStripePriceParamsOrThrow } from 'src/engine/core-modules/billing/utils/build-suspended-seat-stripe-price-params-or-throw.util';

const fullSeatPrice = {
  id: 'price_full',
  currency: 'usd',
  unit_amount_decimal: '1900',
  tax_behavior: 'exclusive' as const,
  recurring: { interval: 'month' as const, interval_count: 1 },
};

describe('buildSuspendedSeatStripePriceParamsOrThrow', () => {
  it('halves the full seat price and links back to it', () => {
    expect(
      buildSuspendedSeatStripePriceParamsOrThrow({
        stripeProductId: 'suspended_seat_prod',
        fullSeatPrice,
      }),
    ).toEqual({
      product: 'suspended_seat_prod',
      currency: 'usd',
      unit_amount_decimal: '950',
      tax_behavior: 'exclusive',
      recurring: { interval: 'month', interval_count: 1 },
      metadata: { fullSeatPriceId: 'price_full' },
    });
  });

  it('keeps the half cent of an odd amount', () => {
    expect(
      buildSuspendedSeatStripePriceParamsOrThrow({
        stripeProductId: 'suspended_seat_prod',
        fullSeatPrice: { ...fullSeatPrice, unit_amount_decimal: '1905' },
      }).unit_amount_decimal,
    ).toBe('952.5');
  });

  it('halves every other currency and leaves out the default one', () => {
    expect(
      buildSuspendedSeatStripePriceParamsOrThrow({
        stripeProductId: 'suspended_seat_prod',
        fullSeatPrice: {
          ...fullSeatPrice,
          currency_options: {
            usd: { unit_amount_decimal: '1900', tax_behavior: 'exclusive' },
            eur: { unit_amount_decimal: '1700', tax_behavior: 'inclusive' },
          },
        },
      }).currency_options,
    ).toEqual({
      eur: { unit_amount_decimal: '850', tax_behavior: 'inclusive' },
    });
  });

  it.each([
    ['has no unit amount', { unit_amount_decimal: null }],
    ['is not recurring', { recurring: null }],
  ])('refuses a full seat price that %s', (reason, override) => {
    expect(() =>
      buildSuspendedSeatStripePriceParamsOrThrow({
        stripeProductId: 'suspended_seat_prod',
        fullSeatPrice: { ...fullSeatPrice, ...override },
      }),
    ).toThrow(`Full seat price price_full ${reason}`);
  });
});
