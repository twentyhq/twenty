/* @license Enterprise */

import {
  BillingException,
  BillingExceptionCode,
} from 'src/engine/core-modules/billing/billing.exception';
import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { parseIncludedApplicationPricesPerSeatOrThrow } from 'src/engine/core-modules/billing/utils/parse-included-application-prices-per-seat-or-throw.util';

const PRICE_UNIVERSAL_IDENTIFIER = 'b7e41d08-2a93-4f5c-8d16-0c9e3b5a7f21';

const buildProduct = (includedApplicationPricesPerSeat?: string) => ({
  stripeProductId: 'prod_base',
  metadata: {
    productKey: BillingProductKey.BASE_PRODUCT,
    includedApplicationPricesPerSeat,
  },
});

describe('parseIncludedApplicationPricesPerSeatOrThrow', () => {
  it.each([undefined, ''])(
    'includes nothing when the metadata is %p',
    (includedApplicationPricesPerSeat) => {
      expect(
        parseIncludedApplicationPricesPerSeatOrThrow(
          buildProduct(includedApplicationPricesPerSeat),
        ),
      ).toEqual(new Map());
    },
  );

  it('reads the included quantity per seat of each price', () => {
    expect(
      parseIncludedApplicationPricesPerSeatOrThrow(
        buildProduct(JSON.stringify({ [PRICE_UNIVERSAL_IDENTIFIER]: 1 })),
      ),
    ).toEqual(new Map([[PRICE_UNIVERSAL_IDENTIFIER, 1]]));
  });

  it.each([
    ['malformed JSON', '{'],
    [
      'several JSON values',
      `{}, ${JSON.stringify({ [PRICE_UNIVERSAL_IDENTIFIER]: 1 })}`,
    ],
    ['a list', JSON.stringify([PRICE_UNIVERSAL_IDENTIFIER])],
    ['a key that is not a UUID', JSON.stringify({ linkedin: 1 })],
    [
      'a quantity that is not a number',
      JSON.stringify({ [PRICE_UNIVERSAL_IDENTIFIER]: '1' }),
    ],
    ['a zero quantity', JSON.stringify({ [PRICE_UNIVERSAL_IDENTIFIER]: 0 })],
    [
      'a fractional quantity',
      JSON.stringify({ [PRICE_UNIVERSAL_IDENTIFIER]: 0.5 }),
    ],
  ])('throws on %s', (_case, includedApplicationPricesPerSeat) => {
    const parse = () =>
      parseIncludedApplicationPricesPerSeatOrThrow(
        buildProduct(includedApplicationPricesPerSeat),
      );

    expect(parse).toThrow(BillingException);
    expect(parse).toThrow(
      expect.objectContaining({
        code: BillingExceptionCode.BILLING_PRODUCT_METADATA_INVALID,
      }),
    );
  });
});
