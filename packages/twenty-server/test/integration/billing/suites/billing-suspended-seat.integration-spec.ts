import {
  getSeededBillingWorkspaceId,
  setupResourceCreditSubscription,
  TEST_STRIPE_SUBSCRIPTION_ID,
} from 'test/integration/billing/utils/billing-credit-fixtures.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import type Stripe from 'stripe';

import { BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';
import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { SubscriptionInterval } from 'src/engine/core-modules/billing/enums/billing-subscription-interval.enum';
import { type BillingSubscriptionUpdateService } from 'src/engine/core-modules/billing/services/billing-subscription-update.service';
import { type BillingSubscriptionService } from 'src/engine/core-modules/billing/services/billing-subscription.service';
import { type StripePriceService } from 'src/engine/core-modules/billing/stripe/services/stripe-price.service';
import { type StripeProductService } from 'src/engine/core-modules/billing/stripe/services/stripe-product.service';
import { type StripeSubscriptionScheduleService } from 'src/engine/core-modules/billing/stripe/services/stripe-subscription-schedule.service';
import { type StripeSubscriptionService } from 'src/engine/core-modules/billing/stripe/services/stripe-subscription.service';
import {
  type SubscriptionUpdate,
  SubscriptionUpdateType,
} from 'src/engine/core-modules/billing/types/billing-subscription-update.type';
import { type SubscriptionWithSchedule } from 'src/engine/core-modules/billing/types/billing-subscription-with-schedule.type';

const PRODUCT_PREFIX = 'prod_suspended_seat_test';
const PRICE_PREFIX = 'price_suspended_seat_test';
const FULL_SEAT_SUBSCRIPTION_ITEM_ID = 'si_suspended_seat_test_full';
const SUSPENDED_SUBSCRIPTION_ITEM_ID = 'si_suspended_seat_test_suspended';
const CREDIT_SUBSCRIPTION_ITEM_ID = 'si_resource_credit_test';
const CREDIT_PRICE_ID = 'price_resource_credit_test';
const SCHEDULE_ID = 'sub_sched_suspended_seat_test';
const CURRENT_PERIOD_START = 1_800_000_000;
const CURRENT_PERIOD_END = 1_802_592_000;
const SUSPENDED_SEATS = 2;
const CREATED_HALF_PRICE_PRODUCT_ID = `suspended_seat_${PRODUCT_PREFIX}_${BillingPlanKey.ENTERPRISE}_${BillingProductKey.FULL_SEAT}`;
const CREATED_HALF_PRICE_ID = `${PRICE_PREFIX}_created_half_price`;

const query = async (sql: string, params: unknown[] = []) =>
  globalThis.testDataSource.query(sql, params);

type CatalogProduct = {
  planKey: BillingPlanKey;
  productKey: BillingProductKey;
};

type CatalogPrice = CatalogProduct & { interval: SubscriptionInterval };

const buildProductId = ({ planKey, productKey }: CatalogProduct) =>
  `${PRODUCT_PREFIX}_${planKey}_${productKey}`;

const buildPriceId = ({ planKey, productKey, interval }: CatalogPrice) =>
  `${PRICE_PREFIX}_${planKey}_${productKey}_${interval}`;

const buildPriceMetadata = ({
  planKey,
  productKey,
  interval,
}: CatalogPrice) => {
  switch (productKey) {
    case BillingProductKey.SUSPENDED_SEAT:
      return {
        fullSeatPriceId: buildPriceId({
          planKey,
          productKey: BillingProductKey.FULL_SEAT,
          interval,
        }),
      };
    case BillingProductKey.RESOURCE_CREDIT:
      return { credit_amount: '1000000' };
    default:
      return {};
  }
};

const insertProductWithPrices = async ({
  planKey,
  productKey,
}: CatalogProduct) => {
  await query(
    `INSERT INTO core."billingProduct" ("stripeProductId", active, name, description, metadata)
     VALUES ($1, true, $1, '', $2)`,
    [
      buildProductId({ planKey, productKey }),
      JSON.stringify({ planKey, productKey, priceUsageBased: 'LICENSED' }),
    ],
  );

  for (const interval of [
    SubscriptionInterval.Month,
    SubscriptionInterval.Year,
  ]) {
    await query(
      `INSERT INTO core."billingPrice"
         ("stripePriceId", "stripeProductId", active, currency, "taxBehavior",
          type, "billingScheme", "usageType", interval, "unitAmount", metadata)
       VALUES ($1, $2, true, 'usd', 'UNSPECIFIED', 'RECURRING', 'PER_UNIT', 'LICENSED', $3, 1000, $4)`,
      [
        buildPriceId({ planKey, productKey, interval }),
        buildProductId({ planKey, productKey }),
        interval,
        JSON.stringify(buildPriceMetadata({ planKey, productKey, interval })),
      ],
    );
  }
};

const deleteYearlyHalfPrice = async (planKey: BillingPlanKey) =>
  query(`DELETE FROM core."billingPrice" WHERE "stripePriceId" = $1`, [
    buildPriceId({
      planKey,
      productKey: BillingProductKey.SUSPENDED_SEAT,
      interval: SubscriptionInterval.Year,
    }),
  ]);

const buildStripeYearlyPrice = (overrides: Partial<Stripe.Price>) =>
  ({
    active: true,
    currency: 'usd',
    nickname: null,
    tax_behavior: 'unspecified',
    type: 'recurring',
    billing_scheme: 'per_unit',
    transform_quantity: null,
    recurring: { interval: 'year', interval_count: 1, usage_type: 'licensed' },
    metadata: {},
    ...overrides,
  }) as Stripe.Response<Stripe.Price>;

const buildStripeHalfPrice = (fullSeatPriceId: string) =>
  buildStripeYearlyPrice({
    id: CREATED_HALF_PRICE_ID,
    product: CREATED_HALF_PRICE_PRODUCT_ID,
    unit_amount: 500,
    unit_amount_decimal: '500',
    metadata: { fullSeatPriceId },
  });

describe('Suspended seat billing (integration)', () => {
  let workspaceId: string;
  let billingSubscriptionId: string;
  let updateSubscriptionSpy: jest.SpyInstance;
  let updateScheduleSpy: jest.SpyInstance;
  let loadSubscriptionScheduleSpy: jest.SpyInstance;
  let createPriceSpy: jest.SpyInstance;
  let getPricesByProductIdSpy: jest.SpyInstance;
  let subscriptionWithSchedule: SubscriptionWithSchedule;
  let spies: jest.SpyInstance[];

  const updateSubscription = (subscriptionUpdate: SubscriptionUpdate) =>
    getAppProviderByClassName<BillingSubscriptionUpdateService>(
      'BillingSubscriptionUpdateService',
    ).updateSubscription(
      workspaceId,
      billingSubscriptionId,
      subscriptionUpdate,
    );

  const cleanUpCatalog = async () => {
    await query(
      `DELETE FROM core."billingSubscriptionItem" WHERE "stripeSubscriptionItemId" = ANY($1)`,
      [[FULL_SEAT_SUBSCRIPTION_ITEM_ID, SUSPENDED_SUBSCRIPTION_ITEM_ID]],
    );
    await query(
      `DELETE FROM core."billingPrice" WHERE starts_with("stripePriceId", $1)`,
      [PRICE_PREFIX],
    );
    await query(
      `DELETE FROM core."billingProduct" WHERE starts_with("stripeProductId", $1)`,
      [PRODUCT_PREFIX],
    );
    await query(
      `DELETE FROM core."billingProduct" WHERE starts_with("stripeProductId", $1)`,
      [`suspended_seat_${PRODUCT_PREFIX}`],
    );
  };

  beforeEach(async () => {
    spies = [];

    workspaceId = await getSeededBillingWorkspaceId();
    await cleanUpCatalog();

    ({ subscriptionId: billingSubscriptionId } =
      await setupResourceCreditSubscription({
        workspaceId,
        periodStart: new Date(CURRENT_PERIOD_START * 1000),
        periodEnd: new Date(CURRENT_PERIOD_END * 1000),
        creditAmountMicro: 1_000_000,
      }));

    for (const planKey of [BillingPlanKey.ENTERPRISE, BillingPlanKey.PRO]) {
      await insertProductWithPrices({
        planKey,
        productKey: BillingProductKey.FULL_SEAT,
      });
      await insertProductWithPrices({
        planKey,
        productKey: BillingProductKey.RESOURCE_CREDIT,
      });
      await insertProductWithPrices({
        planKey,
        productKey: BillingProductKey.SUSPENDED_SEAT,
      });
    }

    const stripeItems = [
      {
        id: FULL_SEAT_SUBSCRIPTION_ITEM_ID,
        productKey: BillingProductKey.FULL_SEAT,
        quantity: 3,
      },
      {
        id: SUSPENDED_SUBSCRIPTION_ITEM_ID,
        productKey: BillingProductKey.SUSPENDED_SEAT,
        quantity: SUSPENDED_SEATS,
      },
    ].map(({ id, productKey, quantity }) => ({
      id,
      productId: buildProductId({
        planKey: BillingPlanKey.ENTERPRISE,
        productKey: productKey,
      }),
      price: {
        id: buildPriceId({
          planKey: BillingPlanKey.ENTERPRISE,
          productKey: productKey,
          interval: SubscriptionInterval.Month,
        }),
      },
      quantity,
      current_period_end: CURRENT_PERIOD_END,
    }));

    for (const { id, productId, price, quantity } of stripeItems) {
      await query(
        `INSERT INTO core."billingSubscriptionItem"
           ("billingSubscriptionId", "stripeSubscriptionId", "stripeProductId",
            "stripePriceId", "stripeSubscriptionItemId", quantity, metadata)
         VALUES ($1, $2, $3, $4, $5, $6, '{}')`,
        [
          billingSubscriptionId,
          TEST_STRIPE_SUBSCRIPTION_ID,
          productId,
          price.id,
          id,
          quantity,
        ],
      );
    }

    const stripeSubscription = {
      id: TEST_STRIPE_SUBSCRIPTION_ID,
      items: {
        data: [
          ...stripeItems,
          {
            id: CREDIT_SUBSCRIPTION_ITEM_ID,
            price: { id: CREDIT_PRICE_ID },
            quantity: 1,
            current_period_end: CURRENT_PERIOD_END,
          },
        ],
      },
    };

    const stripeSubscriptionScheduleService =
      getAppProviderByClassName<StripeSubscriptionScheduleService>(
        'StripeSubscriptionScheduleService',
      );
    const billingSubscriptionService =
      getAppProviderByClassName<BillingSubscriptionService>(
        'BillingSubscriptionService',
      );

    updateSubscriptionSpy = jest
      .spyOn(
        getAppProviderByClassName<StripeSubscriptionService>(
          'StripeSubscriptionService',
        ),
        'updateSubscription',
      )
      .mockResolvedValue(
        stripeSubscription as unknown as Stripe.Response<Stripe.Subscription>,
      );
    updateScheduleSpy = jest
      .spyOn(stripeSubscriptionScheduleService, 'updateSchedule')
      .mockResolvedValue({
        id: SCHEDULE_ID,
      } as unknown as Stripe.Response<Stripe.SubscriptionSchedule>);

    subscriptionWithSchedule =
      stripeSubscription as unknown as SubscriptionWithSchedule;
    loadSubscriptionScheduleSpy = jest
      .spyOn(stripeSubscriptionScheduleService, 'loadSubscriptionSchedule')
      .mockResolvedValue({
        subscription: subscriptionWithSchedule,
      });

    const stripePriceService =
      getAppProviderByClassName<StripePriceService>('StripePriceService');

    createPriceSpy = jest
      .spyOn(stripePriceService, 'createPrice')
      .mockImplementation(async ({ metadata }) =>
        buildStripeHalfPrice(String(metadata?.fullSeatPriceId)),
      );
    getPricesByProductIdSpy = jest
      .spyOn(stripePriceService, 'getPricesByProductId')
      .mockResolvedValue([]);

    spies = [
      createPriceSpy,
      getPricesByProductIdSpy,
      jest
        .spyOn(stripePriceService, 'getPriceByPriceId')
        .mockImplementation(async (id) =>
          buildStripeYearlyPrice({ id, unit_amount_decimal: '1000' }),
        ),
      jest
        .spyOn(
          getAppProviderByClassName<StripeProductService>(
            'StripeProductService',
          ),
          'getOrCreateProduct',
        )
        .mockImplementation(
          async ({ id, name, metadata }) =>
            ({
              id,
              name,
              metadata,
              active: true,
              images: [],
              marketing_features: [],
            }) as unknown as Stripe.Product,
        ),
      updateSubscriptionSpy,
      updateScheduleSpy,
      loadSubscriptionScheduleSpy,
      jest
        .spyOn(stripeSubscriptionScheduleService, 'createSubscriptionSchedule')
        .mockResolvedValue({
          schedule: {
            id: SCHEDULE_ID,
          } as unknown as Stripe.Response<Stripe.SubscriptionSchedule>,
          currentPhase: {
            start_date: CURRENT_PERIOD_START,
            end_date: CURRENT_PERIOD_END,
            items: stripeSubscription.items.data.map(({ price, quantity }) => ({
              price: price.id,
              quantity,
            })),
          } as unknown as Stripe.SubscriptionSchedule.Phase,
        }),
      jest
        .spyOn(billingSubscriptionService, 'syncSubscriptionToDatabase')
        .mockImplementation(async ({ workspaceId }) =>
          billingSubscriptionService.getCurrentBillingSubscriptionOrThrow({
            workspaceId,
          }),
        ),
    ];
  }, 120000);

  afterEach(async () => {
    spies.forEach((spy) => spy.mockRestore());
    await cleanUpCatalog();
  }, 120000);

  it('moves suspended seats to the yearly half price with the rest of the subscription', async () => {
    await updateSubscription({
      type: SubscriptionUpdateType.INTERVAL,
      newInterval: SubscriptionInterval.Year,
    });

    expect(updateSubscriptionSpy).toHaveBeenCalledTimes(1);
    expect(updateSubscriptionSpy).toHaveBeenCalledWith(
      TEST_STRIPE_SUBSCRIPTION_ID,
      expect.objectContaining({
        items: expect.arrayContaining([
          expect.objectContaining({
            id: FULL_SEAT_SUBSCRIPTION_ITEM_ID,
            price: buildPriceId({
              planKey: BillingPlanKey.ENTERPRISE,
              productKey: BillingProductKey.FULL_SEAT,
              interval: SubscriptionInterval.Year,
            }),
          }),
          {
            id: SUSPENDED_SUBSCRIPTION_ITEM_ID,
            price: buildPriceId({
              planKey: BillingPlanKey.ENTERPRISE,
              productKey: BillingProductKey.SUSPENDED_SEAT,
              interval: SubscriptionInterval.Year,
            }),
            quantity: SUSPENDED_SEATS,
          },
        ]),
      }),
    );
  }, 120000);

  it('moves suspended seats to the half price of the plan a scheduled downgrade targets', async () => {
    await updateSubscription({
      type: SubscriptionUpdateType.PLAN,
      newPlan: BillingPlanKey.PRO,
    });

    expect(updateScheduleSpy).toHaveBeenCalledTimes(1);

    const [currentPhase, nextPhase] = updateScheduleSpy.mock.calls[0][1].phases;

    expect(currentPhase.items).toContainEqual({
      price: buildPriceId({
        planKey: BillingPlanKey.ENTERPRISE,
        productKey: BillingProductKey.SUSPENDED_SEAT,
        interval: SubscriptionInterval.Month,
      }),
      quantity: SUSPENDED_SEATS,
    });
    expect(nextPhase.items).toContainEqual({
      price: buildPriceId({
        planKey: BillingPlanKey.PRO,
        productKey: BillingProductKey.SUSPENDED_SEAT,
        interval: SubscriptionInterval.Month,
      }),
      quantity: SUSPENDED_SEATS,
    });
  }, 120000);

  it('keeps the suspended seat price and quantity when only the seat count changes', async () => {
    await updateSubscription({
      type: SubscriptionUpdateType.QUANTITIES,
      newSeats: 4,
    });

    expect(updateSubscriptionSpy).toHaveBeenCalledTimes(1);
    expect(updateSubscriptionSpy).toHaveBeenCalledWith(
      TEST_STRIPE_SUBSCRIPTION_ID,
      expect.objectContaining({
        items: expect.arrayContaining([
          expect.objectContaining({
            id: FULL_SEAT_SUBSCRIPTION_ITEM_ID,
            quantity: 4,
          }),
          {
            id: SUSPENDED_SUBSCRIPTION_ITEM_ID,
            price: buildPriceId({
              planKey: BillingPlanKey.ENTERPRISE,
              productKey: BillingProductKey.SUSPENDED_SEAT,
              interval: SubscriptionInterval.Month,
            }),
            quantity: SUSPENDED_SEATS,
          },
        ]),
      }),
    );
  }, 120000);

  it('creates the missing half price from the full price', async () => {
    await deleteYearlyHalfPrice(BillingPlanKey.ENTERPRISE);

    await updateSubscription({
      type: SubscriptionUpdateType.INTERVAL,
      newInterval: SubscriptionInterval.Year,
    });

    const fullSeatPriceId = buildPriceId({
      planKey: BillingPlanKey.ENTERPRISE,
      productKey: BillingProductKey.FULL_SEAT,
      interval: SubscriptionInterval.Year,
    });

    expect(createPriceSpy).toHaveBeenCalledTimes(1);
    expect(createPriceSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        unit_amount_decimal: '500',
        recurring: { interval: 'year', interval_count: 1 },
        metadata: { fullSeatPriceId },
      }),
    );
    expect(updateSubscriptionSpy).toHaveBeenCalledTimes(1);
    expect(updateSubscriptionSpy.mock.calls[0][1].items).toContainEqual({
      id: SUSPENDED_SUBSCRIPTION_ITEM_ID,
      price: CREATED_HALF_PRICE_ID,
      quantity: SUSPENDED_SEATS,
    });

    const [storedPrice] = await query(
      `SELECT price."unitAmount"::int AS "unitAmount", price.metadata, product.metadata AS "productMetadata"
       FROM core."billingPrice" price
       JOIN core."billingProduct" product USING ("stripeProductId")
       WHERE price."stripePriceId" = $1`,
      [CREATED_HALF_PRICE_ID],
    );

    expect(storedPrice).toEqual({
      unitAmount: 500,
      metadata: { fullSeatPriceId },
      productMetadata: {
        planKey: BillingPlanKey.ENTERPRISE,
        productKey: BillingProductKey.SUSPENDED_SEAT,
        priceUsageBased: 'LICENSED',
      },
    });
  }, 120000);

  it('reuses a half price that Stripe has and our catalog misses', async () => {
    await deleteYearlyHalfPrice(BillingPlanKey.ENTERPRISE);
    getPricesByProductIdSpy.mockResolvedValue([
      buildStripeHalfPrice(
        buildPriceId({
          planKey: BillingPlanKey.ENTERPRISE,
          productKey: BillingProductKey.FULL_SEAT,
          interval: SubscriptionInterval.Year,
        }),
      ),
    ]);

    await updateSubscription({
      type: SubscriptionUpdateType.INTERVAL,
      newInterval: SubscriptionInterval.Year,
    });

    expect(createPriceSpy).not.toHaveBeenCalled();
    expect(updateSubscriptionSpy.mock.calls[0][1].items).toContainEqual({
      id: SUSPENDED_SUBSCRIPTION_ITEM_ID,
      price: CREATED_HALF_PRICE_ID,
      quantity: SUSPENDED_SEATS,
    });
  }, 120000);

  it('leaves the subscription untouched when the half price of the scheduled phase cannot be created', async () => {
    loadSubscriptionScheduleSpy.mockResolvedValue({
      subscription: subscriptionWithSchedule,
      schedule: { id: SCHEDULE_ID },
      currentPhase: { start_date: CURRENT_PERIOD_START, items: [] },
      nextPhase: {
        start_date: CURRENT_PERIOD_END,
        items: [
          BillingProductKey.FULL_SEAT,
          BillingProductKey.RESOURCE_CREDIT,
          BillingProductKey.SUSPENDED_SEAT,
        ].map((productKey) => ({
          price: buildPriceId({
            planKey: BillingPlanKey.PRO,
            productKey,
            interval: SubscriptionInterval.Month,
          }),
          quantity: 1,
        })),
      },
    });
    await deleteYearlyHalfPrice(BillingPlanKey.PRO);
    createPriceSpy.mockRejectedValue(new Error('Stripe is unavailable'));

    await expect(
      updateSubscription({
        type: SubscriptionUpdateType.INTERVAL,
        newInterval: SubscriptionInterval.Year,
      }),
    ).rejects.toThrow('Stripe is unavailable');

    expect(updateSubscriptionSpy).not.toHaveBeenCalled();
    expect(updateScheduleSpy).not.toHaveBeenCalled();
  }, 120000);
});
