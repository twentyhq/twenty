/* @license Enterprise */

import { computeBillableApplicationProducts } from 'src/engine/core-modules/billing/utils/compute-billable-application-products.util';

const INCLUDED_PRICE_UNIVERSAL_IDENTIFIER =
  'b7e41d08-2a93-4f5c-8d16-0c9e3b5a7f21';
const OTHER_PRICE_UNIVERSAL_IDENTIFIER = '3f0c9a52-6b1e-4d7a-9c35-8e2f1a4b7d60';

const includedApplicationPricesPerSeat = new Map([
  [INCLUDED_PRICE_UNIVERSAL_IDENTIFIER, 1],
]);

describe('computeBillableApplicationProducts', () => {
  it('bills every unit when the plan includes nothing', () => {
    expect(
      computeBillableApplicationProducts({
        targetApplicationProducts: [
          {
            applicationPriceUniversalIdentifier:
              INCLUDED_PRICE_UNIVERSAL_IDENTIFIER,
            quantity: 3,
          },
        ],
        seats: 5,
        includedApplicationPricesPerSeat: new Map(),
      }),
    ).toEqual([
      {
        applicationPriceUniversalIdentifier:
          INCLUDED_PRICE_UNIVERSAL_IDENTIFIER,
        quantity: 3,
      },
    ]);
  });

  it.each([
    { quantity: 3, seats: 5 },
    { quantity: 5, seats: 5 },
  ])(
    'bills nothing for $quantity units covered by $seats seats',
    ({ quantity, seats }) => {
      expect(
        computeBillableApplicationProducts({
          targetApplicationProducts: [
            {
              applicationPriceUniversalIdentifier:
                INCLUDED_PRICE_UNIVERSAL_IDENTIFIER,
              quantity,
            },
          ],
          seats,
          includedApplicationPricesPerSeat,
        }),
      ).toEqual([]);
    },
  );

  it('bills only the units above what the seats include', () => {
    expect(
      computeBillableApplicationProducts({
        targetApplicationProducts: [
          {
            applicationPriceUniversalIdentifier:
              INCLUDED_PRICE_UNIVERSAL_IDENTIFIER,
            quantity: 7,
          },
        ],
        seats: 5,
        includedApplicationPricesPerSeat,
      }),
    ).toEqual([
      {
        applicationPriceUniversalIdentifier:
          INCLUDED_PRICE_UNIVERSAL_IDENTIFIER,
        quantity: 2,
      },
    ]);
  });

  it('multiplies the included quantity by the seats', () => {
    expect(
      computeBillableApplicationProducts({
        targetApplicationProducts: [
          {
            applicationPriceUniversalIdentifier:
              INCLUDED_PRICE_UNIVERSAL_IDENTIFIER,
            quantity: 7,
          },
        ],
        seats: 3,
        includedApplicationPricesPerSeat: new Map([
          [INCLUDED_PRICE_UNIVERSAL_IDENTIFIER, 2],
        ]),
      }),
    ).toEqual([
      {
        applicationPriceUniversalIdentifier:
          INCLUDED_PRICE_UNIVERSAL_IDENTIFIER,
        quantity: 1,
      },
    ]);
  });

  it('leaves a price the plan does not include untouched', () => {
    expect(
      computeBillableApplicationProducts({
        targetApplicationProducts: [
          {
            applicationPriceUniversalIdentifier:
              OTHER_PRICE_UNIVERSAL_IDENTIFIER,
            quantity: 3,
          },
        ],
        seats: 5,
        includedApplicationPricesPerSeat,
      }),
    ).toEqual([
      {
        applicationPriceUniversalIdentifier: OTHER_PRICE_UNIVERSAL_IDENTIFIER,
        quantity: 3,
      },
    ]);
  });
});
