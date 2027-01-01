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

const PRODUCT_PREFIX = 'prod_full_seat_key_test';
const PRICE_PREFIX = 'price_full_seat_key_test';
const SEAT_SUBSCRIPTION_ITEM_ID = 'si_full_seat_key_test';
const CREDIT_SUBSCRIPTION_ITEM_ID = 'si_resource_credit_test';
const CREDIT_PRICE_ID = 'price_resource_credit_test';
const SCHEDULE_ID = 'sub_sched_full_seat_key_test';
const CURRENT_PERIOD_START = 1_800_000_000;
const CURRENT_PERIOD_END = 1_802_592_000;
const SEATS = 3;

const query = async (sql: string, params: unknown[] = []) =>
  globalThis.testDataSource.query(sql, params);

type CatalogProductName = 'seat' | 'credit';

const buildProductId = ({
  planKey,
  name,
}: {
  planKey: BillingPlanKey;
  name: CatalogProductName;
}) => `${PRODUCT_PREFIX}_${planKey}_${name}`;

const buildPriceId = ({
  planKey,
  name,
  interval,
}: {
  planKey: BillingPlanKey;
  name: CatalogProductName;
  interval: SubscriptionInterval;
}) => `${PRICE_PREFIX}_${planKey}_${name}_${interval}`;

const insertProductWithPrices = async ({
  planKey,
  name,
  productKey,
}: {
  planKey: BillingPlanKey;
  name: CatalogProductName;
  productKey: BillingProductKey;
}) => {
  await query(
    `INSERT INTO core."billingProduct" ("stripeProductId", active, name, description, metadata)
     VALUES ($1, true, $1, '', $2)`,
    [
      buildProductId({ planKey, name }),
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
        buildPriceId({ planKey, name, interval }),
        buildProductId({ planKey, name }),
        interval,
        JSON.stringify(name === 'credit' ? { credit_amount: '1000000' } : {}),
      ],
    );
  }
};

const cleanUpCatalog = async () => {
  await query(
    `DELETE FROM core."billingSubscriptionItem" WHERE "stripeSubscriptionItemId" = $1`,
    [SEAT_SUBSCRIPTION_ITEM_ID],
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

describe.each([
  {
    catalog: 'every product on BASE_PRODUCT',
    enterpriseKey: BillingProductKey.BASE_PRODUCT,
    proKey: BillingProductKey.BASE_PRODUCT,
  },
  {
    catalog: 'every product on FULL_SEAT',
    enterpriseKey: BillingProductKey.FULL_SEAT,
    proKey: BillingProductKey.FULL_SEAT,
  },
  {
    catalog: 'only the subscribed product on FULL_SEAT',
    enterpriseKey: BillingProductKey.FULL_SEAT,
    proKey: BillingProductKey.BASE_PRODUCT,
  },
])(
  'Full seat product key with $catalog (integration)',
  ({ enterpriseKey, proKey }) => {
    let workspaceId: string;
    let billingSubscriptionId: string;
    let updateSubscriptionSpy: jest.SpyInstance;
    let updateScheduleSpy: jest.SpyInstance;
    let spies: jest.SpyInstance[];

    const updateSubscription = (subscriptionUpdate: SubscriptionUpdate) =>
      getAppProviderByClassName<BillingSubscriptionUpdateService>(
        'BillingSubscriptionUpdateService',
      ).updateSubscription(
        workspaceId,
        billingSubscriptionId,
        subscriptionUpdate,
      );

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

      for (const { planKey, productKey } of [
        { planKey: BillingPlanKey.ENTERPRISE, productKey: enterpriseKey },
        { planKey: BillingPlanKey.PRO, productKey: proKey },
      ]) {
        await insertProductWithPrices({ planKey, name: 'seat', productKey });
        await insertProductWithPrices({
          planKey,
          name: 'credit',
          productKey: BillingProductKey.RESOURCE_CREDIT,
        });
      }

      const seatPriceId = buildPriceId({
        planKey: BillingPlanKey.ENTERPRISE,
        name: 'seat',
        interval: SubscriptionInterval.Month,
      });

      await query(
        `INSERT INTO core."billingSubscriptionItem"
           ("billingSubscriptionId", "stripeSubscriptionId", "stripeProductId",
            "stripePriceId", "stripeSubscriptionItemId", quantity, metadata)
         VALUES ($1, $2, $3, $4, $5, $6, '{}')`,
        [
          billingSubscriptionId,
          TEST_STRIPE_SUBSCRIPTION_ID,
          buildProductId({ planKey: BillingPlanKey.ENTERPRISE, name: 'seat' }),
          seatPriceId,
          SEAT_SUBSCRIPTION_ITEM_ID,
          SEATS,
        ],
      );

      const stripeSubscription = {
        id: TEST_STRIPE_SUBSCRIPTION_ID,
        items: {
          data: [
            {
              id: SEAT_SUBSCRIPTION_ITEM_ID,
              price: { id: seatPriceId },
              quantity: SEATS,
              current_period_end: CURRENT_PERIOD_END,
            },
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

      spies = [
        updateSubscriptionSpy,
        updateScheduleSpy,
        jest
          .spyOn(stripeSubscriptionScheduleService, 'loadSubscriptionSchedule')
          .mockResolvedValue({
            subscription:
              stripeSubscription as unknown as SubscriptionWithSchedule,
          }),
        jest
          .spyOn(
            stripeSubscriptionScheduleService,
            'createSubscriptionSchedule',
          )
          .mockResolvedValue({
            schedule: {
              id: SCHEDULE_ID,
            } as unknown as Stripe.Response<Stripe.SubscriptionSchedule>,
            currentPhase: {
              start_date: CURRENT_PERIOD_START,
              end_date: CURRENT_PERIOD_END,
              items: stripeSubscription.items.data.map(
                ({ price, quantity }) => ({ price: price.id, quantity }),
              ),
            } as unknown as Stripe.SubscriptionSchedule.Phase,
          }),
        jest
          .spyOn(billingSubscriptionService, 'syncSubscriptionToDatabase')
          .mockImplementation(async () =>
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

    it('lists the seat products of both plans for sale', async () => {
      const plans =
        await getAppProviderByClassName<BillingPlanService>(
          'BillingPlanService',
        ).listPlans();

      const baseProductIds = plans.flatMap(({ baseProducts }) =>
        baseProducts.map(({ stripeProductId }) => stripeProductId),
      );

      expect(baseProductIds).toEqual(
        expect.arrayContaining([
          buildProductId({ planKey: BillingPlanKey.ENTERPRISE, name: 'seat' }),
          buildProductId({ planKey: BillingPlanKey.PRO, name: 'seat' }),
        ]),
      );
    }, 120000);

    it('moves the seats to the yearly price', async () => {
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
              id: SEAT_SUBSCRIPTION_ITEM_ID,
              price: buildPriceId({
                planKey: BillingPlanKey.ENTERPRISE,
                name: 'seat',
                interval: SubscriptionInterval.Year,
              }),
            }),
          ]),
        }),
      );
    }, 120000);

    it('schedules a downgrade to the seat price of the other plan', async () => {
      await updateSubscription({
        type: SubscriptionUpdateType.PLAN,
        newPlan: BillingPlanKey.PRO,
      });

      expect(updateScheduleSpy).toHaveBeenCalledTimes(1);

      const [, nextPhase] = updateScheduleSpy.mock.calls[0][1].phases;

      expect(nextPhase.items).toContainEqual(
        expect.objectContaining({
          price: buildPriceId({
            planKey: BillingPlanKey.PRO,
            name: 'seat',
            interval: SubscriptionInterval.Month,
          }),
        }),
      );
    }, 120000);
  },
);
