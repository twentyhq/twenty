/* @license Enterprise */

import {
  BillingException,
  BillingExceptionCode,
} from 'src/engine/core-modules/billing/billing.exception';
import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { parsePlanApplicationBillingOrThrow } from 'src/engine/core-modules/billing/utils/parse-plan-application-billing-or-throw.util';

const APPLICATION_UNIVERSAL_IDENTIFIER = '5d1c7e90-3a4b-4f62-8e19-c0b7a2d4f683';
const OTHER_APPLICATION_UNIVERSAL_IDENTIFIER =
  '9a3e5b17-0c8d-4e21-b6f4-71d2c9e0a385';
const PRICE_UNIVERSAL_IDENTIFIER = 'b7e41d08-2a93-4f5c-8d16-0c9e3b5a7f21';

const buildProduct = (applicationMetadata: Record<string, string> = {}) => ({
  stripeProductId: 'prod_base',
  metadata: {
    productKey: BillingProductKey.BASE_PRODUCT,
    workspaceCreditsPerSeat: '1000',
    ...applicationMetadata,
  },
});

const buildPrices = (planApplicationPrice: unknown) =>
  JSON.stringify({
    prices: { [PRICE_UNIVERSAL_IDENTIFIER]: planApplicationPrice },
  });

describe('parsePlanApplicationBillingOrThrow', () => {
  it('includes nothing when the product names no application', () => {
    expect(parsePlanApplicationBillingOrThrow(buildProduct())).toEqual(
      new Map(),
    );
  });

  it('reads what the plan includes of each application', () => {
    expect(
      parsePlanApplicationBillingOrThrow(
        buildProduct({
          [`app:${APPLICATION_UNIVERSAL_IDENTIFIER}`]: buildPrices({
            includedPerWorkspaceMember: 1,
            includedPerWorkspace: 3,
          }),
          [`app:${OTHER_APPLICATION_UNIVERSAL_IDENTIFIER}`]: buildPrices({
            isFullyIncluded: true,
          }),
        }),
      ),
    ).toEqual(
      new Map([
        [
          APPLICATION_UNIVERSAL_IDENTIFIER,
          {
            prices: {
              [PRICE_UNIVERSAL_IDENTIFIER]: {
                includedPerWorkspaceMember: 1,
                includedPerWorkspace: 3,
              },
            },
          },
        ],
        [
          OTHER_APPLICATION_UNIVERSAL_IDENTIFIER,
          {
            prices: { [PRICE_UNIVERSAL_IDENTIFIER]: { isFullyIncluded: true } },
          },
        ],
      ]),
    );
  });

  it('reads the amount the plan sets for a price, alone or with an included quantity', () => {
    expect(
      parsePlanApplicationBillingOrThrow(
        buildProduct({
          [`app:${APPLICATION_UNIVERSAL_IDENTIFIER}`]: buildPrices({
            amountCents: 500,
          }),
          [`app:${OTHER_APPLICATION_UNIVERSAL_IDENTIFIER}`]: buildPrices({
            amountCents: 500,
            includedPerWorkspace: 1,
          }),
        }),
      ),
    ).toEqual(
      new Map([
        [
          APPLICATION_UNIVERSAL_IDENTIFIER,
          { prices: { [PRICE_UNIVERSAL_IDENTIFIER]: { amountCents: 500 } } },
        ],
        [
          OTHER_APPLICATION_UNIVERSAL_IDENTIFIER,
          {
            prices: {
              [PRICE_UNIVERSAL_IDENTIFIER]: {
                amountCents: 500,
                includedPerWorkspace: 1,
              },
            },
          },
        ],
      ]),
    );
  });

  it.each([
    ['malformed JSON', '{'],
    [
      'several JSON values',
      `{}, ${buildPrices({ includedPerWorkspaceMember: 1 })}`,
    ],
    ['a list', JSON.stringify([PRICE_UNIVERSAL_IDENTIFIER])],
    ['no prices', JSON.stringify({})],
    ['an unknown section', JSON.stringify({ prices: {}, operations: {} })],
    [
      'a price key that is not a UUID',
      JSON.stringify({ prices: { linkedin: { isFullyIncluded: true } } }),
    ],
    ['a price that includes nothing', buildPrices({})],
    ['an unknown price field', buildPrices({ includedPerSeat: 1 })],
    [
      'a quantity that is not a number',
      buildPrices({ includedPerWorkspaceMember: '1' }),
    ],
    ['a zero quantity', buildPrices({ includedPerWorkspace: 0 })],
    ['a fractional quantity', buildPrices({ includedPerWorkspaceMember: 0.5 })],
    ['a full inclusion turned off', buildPrices({ isFullyIncluded: false })],
    ['a zero amount', buildPrices({ amountCents: 0 })],
    ['a fractional amount', buildPrices({ amountCents: 499.5 })],
    ['an amount above the maximum', buildPrices({ amountCents: 100_000_000 })],
    [
      'an amount on a fully included price',
      buildPrices({ amountCents: 500, isFullyIncluded: true }),
    ],
  ])('throws on %s', (_case, planApplicationBilling) => {
    const parse = () =>
      parsePlanApplicationBillingOrThrow(
        buildProduct({
          [`app:${APPLICATION_UNIVERSAL_IDENTIFIER}`]: planApplicationBilling,
        }),
      );

    expect(parse).toThrow(BillingException);
    expect(parse).toThrow(
      expect.objectContaining({
        code: BillingExceptionCode.BILLING_PRODUCT_METADATA_INVALID,
      }),
    );
  });

  it('throws on an application key that is not a UUID', () => {
    expect(() =>
      parsePlanApplicationBillingOrThrow(
        buildProduct({
          'app:linkedin': buildPrices({ isFullyIncluded: true }),
        }),
      ),
    ).toThrow(
      expect.objectContaining({
        code: BillingExceptionCode.BILLING_PRODUCT_METADATA_INVALID,
      }),
    );
  });
});
