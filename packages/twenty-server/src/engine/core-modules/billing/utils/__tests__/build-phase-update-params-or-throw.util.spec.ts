/* @license Enterprise */

import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { buildPhaseUpdateParamsOrThrow } from 'src/engine/core-modules/billing/utils/build-phase-update-params-or-throw.util';

const BASE_PRICE_ID = 'price_base_month';
const CREDIT_PRICE_ID = 'price_credit_month';
const ADD_ON_PRICE_ID = 'price_add_on_month';

const productKeyByPriceId = new Map([
  [BASE_PRICE_ID, BillingProductKey.BASE_PRODUCT],
  [CREDIT_PRICE_ID, BillingProductKey.RESOURCE_CREDIT],
]);

const toUpdatePrices = {
  seatItems: [
    {
      productKey: BillingProductKey.FULL_SEAT as const,
      stripePriceId: 'price_base_year',
      quantity: 7,
    },
  ],
  resourceCreditPriceId: 'price_credit_year',
  applicationItems: [],
};

const PHASE_START = 1_700_000_000;
const NEW_START = 1_750_000_000;

const buildPhase = (items: Array<{ price: string; quantity?: number }>) => ({
  start_date: PHASE_START,
  proration_behavior: 'none' as const,
  items,
});

describe('buildPhaseUpdateParamsOrThrow', () => {
  it('rewrites the base and credit items and leaves an unclassified item untouched', () => {
    const phase = buildPhaseUpdateParamsOrThrow({
      currentPhase: buildPhase([
        { price: BASE_PRICE_ID, quantity: 3 },
        { price: CREDIT_PRICE_ID, quantity: 1 },
        { price: ADD_ON_PRICE_ID, quantity: 1 },
      ]),
      productKeyByPriceId,
      toUpdatePrices,
      startDate: NEW_START,
      endDate: undefined,
    });

    expect(phase.start_date).toBe(NEW_START);
    expect(phase.items).toEqual([
      { price: 'price_base_year', quantity: 7 },
      { price: 'price_credit_year', quantity: 1 },
      { price: ADD_ON_PRICE_ID, quantity: 1 },
    ]);
  });

  it('rewrites the seat item of a product on the FULL_SEAT key', () => {
    const phase = buildPhaseUpdateParamsOrThrow({
      currentPhase: buildPhase([
        { price: BASE_PRICE_ID, quantity: 3 },
        { price: CREDIT_PRICE_ID, quantity: 1 },
      ]),
      productKeyByPriceId: new Map([
        ...productKeyByPriceId,
        [BASE_PRICE_ID, BillingProductKey.FULL_SEAT],
      ]),
      toUpdatePrices,
      startDate: NEW_START,
      endDate: undefined,
    });

    expect(phase.items?.[0]).toEqual({ price: 'price_base_year', quantity: 7 });
  });

  it('replaces the application items of the phase with the target ones', () => {
    const phase = buildPhaseUpdateParamsOrThrow({
      currentPhase: buildPhase([
        { price: BASE_PRICE_ID, quantity: 3 },
        { price: 'price_uninstalled_application_month', quantity: 1 },
        { price: CREDIT_PRICE_ID, quantity: 1 },
        { price: 'price_application_month', quantity: 4 },
      ]),
      productKeyByPriceId: new Map([
        ...productKeyByPriceId,
        ['price_application_month', BillingProductKey.APPLICATION],
        ['price_uninstalled_application_month', BillingProductKey.APPLICATION],
      ]),
      toUpdatePrices: {
        ...toUpdatePrices,
        applicationItems: [
          {
            stripeProductId: 'prod_application',
            stripePriceId: 'price_application_year',
            quantity: 5,
          },
          {
            stripeProductId: 'prod_installed_application',
            stripePriceId: 'price_installed_application_year',
            quantity: 1,
          },
        ],
      },
      startDate: NEW_START,
      endDate: undefined,
    });

    expect(phase.items).toEqual([
      { price: 'price_base_year', quantity: 7 },
      { price: 'price_credit_year', quantity: 1 },
      { price: 'price_application_year', quantity: 5 },
      { price: 'price_installed_application_year', quantity: 1 },
    ]);
  });

  it('keeps an unclassified item whatever its position', () => {
    const phase = buildPhaseUpdateParamsOrThrow({
      currentPhase: buildPhase([
        { price: ADD_ON_PRICE_ID, quantity: 1 },
        { price: BASE_PRICE_ID, quantity: 3 },
        { price: CREDIT_PRICE_ID, quantity: 1 },
      ]),
      productKeyByPriceId,
      toUpdatePrices,
      startDate: NEW_START,
      endDate: undefined,
    });

    expect(phase.items?.[0]).toEqual({ price: ADD_ON_PRICE_ID, quantity: 1 });
  });

  it('keeps an item whose price the catalog does not know', () => {
    const phase = buildPhaseUpdateParamsOrThrow({
      currentPhase: buildPhase([
        { price: BASE_PRICE_ID, quantity: 3 },
        { price: CREDIT_PRICE_ID, quantity: 1 },
        { price: 'price_never_synced', quantity: 2 },
      ]),
      productKeyByPriceId,
      toUpdatePrices,
      startDate: NEW_START,
      endDate: undefined,
    });

    expect(phase.items?.[2]).toEqual({
      price: 'price_never_synced',
      quantity: 2,
    });
  });

  it('throws when the resource credit price is missing from the catalog', () => {
    expect(() =>
      buildPhaseUpdateParamsOrThrow({
        currentPhase: buildPhase([
          { price: BASE_PRICE_ID, quantity: 3 },
          { price: CREDIT_PRICE_ID, quantity: 1 },
        ]),
        productKeyByPriceId: new Map([
          [BASE_PRICE_ID, BillingProductKey.BASE_PRODUCT],
        ]),
        toUpdatePrices,
        startDate: NEW_START,
        endDate: undefined,
      }),
    ).toThrow('Subscription schedule phase has no resource credit item');
  });

  it('throws when the phase carries no full seat item', () => {
    expect(() =>
      buildPhaseUpdateParamsOrThrow({
        currentPhase: buildPhase([{ price: CREDIT_PRICE_ID, quantity: 1 }]),
        productKeyByPriceId,
        toUpdatePrices,
        startDate: NEW_START,
        endDate: undefined,
      }),
    ).toThrow('Subscription schedule phase has no full seat item');
  });

  it('throws when the base product price is missing from the catalog', () => {
    expect(() =>
      buildPhaseUpdateParamsOrThrow({
        currentPhase: buildPhase([
          { price: BASE_PRICE_ID, quantity: 3 },
          { price: CREDIT_PRICE_ID, quantity: 1 },
        ]),
        productKeyByPriceId: new Map(),
        toUpdatePrices,
        startDate: NEW_START,
        endDate: undefined,
      }),
    ).toThrow('Subscription schedule phase has no full seat item');
  });

  it('sets the end date only when one is given', () => {
    const currentPhase = buildPhase([
      { price: BASE_PRICE_ID, quantity: 3 },
      { price: CREDIT_PRICE_ID, quantity: 1 },
    ]);

    const withoutEndDate = buildPhaseUpdateParamsOrThrow({
      currentPhase,
      productKeyByPriceId,
      toUpdatePrices,
      startDate: NEW_START,
      endDate: undefined,
    });

    const withEndDate = buildPhaseUpdateParamsOrThrow({
      currentPhase,
      productKeyByPriceId,
      toUpdatePrices,
      startDate: NEW_START,
      endDate: 1_800_000_000,
    });

    expect(withoutEndDate.end_date).toBeUndefined();
    expect(withEndDate.end_date).toBe(1_800_000_000);
  });
});
