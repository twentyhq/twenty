import {
  getSeededBillingWorkspaceId,
  setupResourceCreditSubscription,
  TEST_STRIPE_SUBSCRIPTION_ID,
} from 'test/integration/billing/utils/billing-credit-fixtures.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import type Stripe from 'stripe';

import { BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';
import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { BillingSeatType } from 'src/engine/core-modules/billing/enums/billing-seat-type.enum';
import { SubscriptionInterval } from 'src/engine/core-modules/billing/enums/billing-subscription-interval.enum';
import { type BillingPlanService } from 'src/engine/core-modules/billing/services/billing-plan.service';
import { type BillingSubscriptionUpdateService } from 'src/engine/core-modules/billing/services/billing-subscription-update.service';
import { type BillingSubscriptionService } from 'src/engine/core-modules/billing/services/billing-subscription.service';
import { type StripeSubscriptionScheduleService } from 'src/engine/core-modules/billing/stripe/services/stripe-subscription-schedule.service';
import { type StripeSubscriptionService } from 'src/engine/core-modules/billing/stripe/services/stripe-subscription.service';
import {
  type SubscriptionUpdate,
  SubscriptionUpdateType,
} from 'src/engine/core-modules/billing/types/billing-subscription-update.type';
import { type SubscriptionWithSchedule } from 'src/engine/core-modules/billing/types/billing-subscription-with-schedule.type';

const PRODUCT_PREFIX = 'prod_suspended_seat_test';
const PRICE_PREFIX = 'price_suspended_seat_test';
const BASE_SUBSCRIPTION_ITEM_ID = 'si_suspended_seat_test_base';
const SUSPENDED_SUBSCRIPTION_ITEM_ID = 'si_suspended_seat_test_suspended';
const CREDIT_SUBSCRIPTION_ITEM_ID = 'si_resource_credit_test';
const CREDIT_PRICE_ID = 'price_resource_credit_test';
const SCHEDULE_ID = 'sub_sched_suspended_seat_test';
const CURRENT_PERIOD_START = 1_800_000_000;
const CURRENT_PERIOD_END = 1_802_592_000;
const SUSPENDED_SEATS = 2;

const query = async (sql: string, params: unknown[] = []) =>
  globalThis.testDataSource.query(sql, params);

type CatalogProduct = {
  planKey: BillingPlanKey;
  productKey: BillingProductKey;
  seatType?: BillingSeatType;
};

const SUSPENDED_SEAT_PRODUCT = {
  productKey: BillingProductKey.BASE_PRODUCT,
  seatType: BillingSeatType.SUSPENDED,
};

type CatalogPrice = CatalogProduct & { interval: SubscriptionInterval };

const buildProductId = ({
  planKey,
  productKey,
  seatType = BillingSeatType.FULL,
}: CatalogProduct) => `${PRODUCT_PREFIX}_${planKey}_${productKey}_${seatType}`;

const buildPriceId = ({
  planKey,
  productKey,
  seatType = BillingSeatType.FULL,
  interval,
}: CatalogPrice) =>
  `${PRICE_PREFIX}_${planKey}_${productKey}_${seatType}_${interval}`;

const buildPriceMetadata = ({
  planKey,
  productKey,
  seatType,
  interval,
}: CatalogPrice) => {
  if (seatType === BillingSeatType.SUSPENDED) {
    return {
      baseProductPriceId: buildPriceId({ planKey, productKey, interval }),
    };
  }

  return productKey === BillingProductKey.RESOURCE_CREDIT
    ? { credit_amount: '1000000' }
    : {};
};

const insertProductWithPrices = async ({
  planKey,
  productKey,
  seatType,
}: CatalogProduct) => {
  await query(
    `INSERT INTO core."billingProduct" ("stripeProductId", active, name, description, metadata)
     VALUES ($1, true, $1, '', $2)`,
    [
      buildProductId({ planKey, productKey, seatType }),
      JSON.stringify({
        planKey,
        productKey,
        seatType,
        priceUsageBased: 'LICENSED',
      }),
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
        buildPriceId({ planKey, productKey, seatType, interval }),
        buildProductId({ planKey, productKey, seatType }),
        interval,
        JSON.stringify(
          buildPriceMetadata({ planKey, productKey, seatType, interval }),
        ),
      ],
    );
  }
};

describe('Suspended seat billing (integration)', () => {
  let workspaceId: string;
  let billingSubscriptionId: string;
  let updateSubscriptionSpy: jest.SpyInstance;
  let updateScheduleSpy: jest.SpyInstance;
  let loadSubscriptionScheduleSpy: jest.SpyInstance;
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
      [[BASE_SUBSCRIPTION_ITEM_ID, SUSPENDED_SUBSCRIPTION_ITEM_ID]],
    );
    await query(
      `DELETE FROM core."billingPrice" WHERE starts_with("stripePriceId", $1)`,
      [PRICE_PREFIX],
    );
    await query(
      `DELETE FROM core."billingProduct" WHERE starts_with("stripeProductId", $1)`,
      [PRODUCT_PREFIX],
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
        productKey: BillingProductKey.BASE_PRODUCT,
      });
      await insertProductWithPrices({
        planKey,
        productKey: BillingProductKey.RESOURCE_CREDIT,
      });
      await insertProductWithPrices({
        planKey,
        ...SUSPENDED_SEAT_PRODUCT,
      });
    }

    const stripeItems = [
      {
        id: SUSPENDED_SUBSCRIPTION_ITEM_ID,
        ...SUSPENDED_SEAT_PRODUCT,
        quantity: SUSPENDED_SEATS,
      },
      {
        id: BASE_SUBSCRIPTION_ITEM_ID,
        productKey: BillingProductKey.BASE_PRODUCT,
        quantity: 3,
      },
    ].map(({ id, quantity, ...product }) => ({
      id,
      productId: buildProductId({
        planKey: BillingPlanKey.ENTERPRISE,
        ...product,
      }),
      price: {
        id: buildPriceId({
          planKey: BillingPlanKey.ENTERPRISE,
          ...product,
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

    spies = [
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
            id: BASE_SUBSCRIPTION_ITEM_ID,
            price: buildPriceId({
              planKey: BillingPlanKey.ENTERPRISE,
              productKey: BillingProductKey.BASE_PRODUCT,
              interval: SubscriptionInterval.Year,
            }),
          }),
          {
            id: SUSPENDED_SUBSCRIPTION_ITEM_ID,
            price: buildPriceId({
              planKey: BillingPlanKey.ENTERPRISE,
              ...SUSPENDED_SEAT_PRODUCT,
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
        ...SUSPENDED_SEAT_PRODUCT,
        interval: SubscriptionInterval.Month,
      }),
      quantity: SUSPENDED_SEATS,
    });
    expect(nextPhase.items).toContainEqual({
      price: buildPriceId({
        planKey: BillingPlanKey.PRO,
        ...SUSPENDED_SEAT_PRODUCT,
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
            id: BASE_SUBSCRIPTION_ITEM_ID,
            quantity: 4,
          }),
          {
            id: SUSPENDED_SUBSCRIPTION_ITEM_ID,
            price: buildPriceId({
              planKey: BillingPlanKey.ENTERPRISE,
              ...SUSPENDED_SEAT_PRODUCT,
              interval: SubscriptionInterval.Month,
            }),
            quantity: SUSPENDED_SEATS,
          },
        ]),
      }),
    );
  }, 120000);

  it('refuses the change before reaching Stripe when the target base price has no half price', async () => {
    await query(
      `UPDATE core."billingPrice" SET active = false WHERE "stripePriceId" = $1`,
      [
        buildPriceId({
          planKey: BillingPlanKey.ENTERPRISE,
          ...SUSPENDED_SEAT_PRODUCT,
          interval: SubscriptionInterval.Year,
        }),
      ],
    );

    await expect(
      updateSubscription({
        type: SubscriptionUpdateType.INTERVAL,
        newInterval: SubscriptionInterval.Year,
      }),
    ).rejects.toThrow('No active suspended seat price for base price');

    expect(updateSubscriptionSpy).not.toHaveBeenCalled();
  }, 120000);

  it('returns the full seats first, so readers of the first base product item get the full seat count', async () => {
    const { billingSubscriptionItems } =
      await getAppProviderByClassName<BillingSubscriptionService>(
        'BillingSubscriptionService',
      ).getCurrentBillingSubscriptionOrThrow({ workspaceId });

    expect(billingSubscriptionItems[0].stripeSubscriptionItemId).toBe(
      BASE_SUBSCRIPTION_ITEM_ID,
    );
  }, 120000);

  it('keeps the suspended seat products out of the plans for sale', async () => {
    const plans =
      await getAppProviderByClassName<BillingPlanService>(
        'BillingPlanService',
      ).listPlans();
    const baseProductIds = plans.flatMap(({ baseProducts }) =>
      baseProducts.map(({ stripeProductId }) => stripeProductId),
    );

    expect(baseProductIds).toContain(
      buildProductId({
        planKey: BillingPlanKey.PRO,
        productKey: BillingProductKey.BASE_PRODUCT,
      }),
    );
    expect(baseProductIds).not.toContain(
      buildProductId({
        planKey: BillingPlanKey.PRO,
        ...SUSPENDED_SEAT_PRODUCT,
      }),
    );
  }, 120000);

  it('changes nothing in Stripe when only the scheduled phase has no half price', async () => {
    loadSubscriptionScheduleSpy.mockResolvedValue({
      subscription: subscriptionWithSchedule,
      schedule: { id: SCHEDULE_ID },
      currentPhase: { start_date: CURRENT_PERIOD_START, items: [] },
      nextPhase: {
        start_date: CURRENT_PERIOD_END,
        items: [
          { productKey: BillingProductKey.BASE_PRODUCT },
          { productKey: BillingProductKey.RESOURCE_CREDIT },
          SUSPENDED_SEAT_PRODUCT,
        ].map((product) => ({
          price: buildPriceId({
            planKey: BillingPlanKey.PRO,
            ...product,
            interval: SubscriptionInterval.Month,
          }),
          quantity: 1,
        })),
      },
    });
    await query(
      `UPDATE core."billingPrice" SET active = false WHERE "stripePriceId" = $1`,
      [
        buildPriceId({
          planKey: BillingPlanKey.PRO,
          ...SUSPENDED_SEAT_PRODUCT,
          interval: SubscriptionInterval.Year,
        }),
      ],
    );

    await expect(
      updateSubscription({
        type: SubscriptionUpdateType.INTERVAL,
        newInterval: SubscriptionInterval.Year,
      }),
    ).rejects.toThrow('No active suspended seat price for base price');

    expect(updateSubscriptionSpy).not.toHaveBeenCalled();
    expect(updateScheduleSpy).not.toHaveBeenCalled();
  }, 120000);
});
