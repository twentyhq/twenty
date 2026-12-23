import { randomUUID } from 'node:crypto';

import Stripe from 'stripe';

import {
  getSeededBillingWorkspaceId,
  setupResourceCreditSubscription,
  TEST_STRIPE_SUBSCRIPTION_ID,
} from 'test/integration/billing/utils/billing-credit-fixtures.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { type ApplicationBillingPrice } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type ApplicationService } from 'src/engine/core-modules/application/application.service';
import { BillingPriceEntity } from 'src/engine/core-modules/billing/entities/billing-price.entity';
import { BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';
import { type BillingPortalWorkspaceService } from 'src/engine/core-modules/billing/services/billing-portal.workspace-service';
import { type BillingSeatService } from 'src/engine/core-modules/billing/services/billing-seat.service';
import { type BillingSubscriptionUpdateService } from 'src/engine/core-modules/billing/services/billing-subscription-update.service';
import { type BillingSubscriptionService } from 'src/engine/core-modules/billing/services/billing-subscription.service';
import { type StripeCheckoutService } from 'src/engine/core-modules/billing/stripe/services/stripe-checkout.service';
import { type StripePriceService } from 'src/engine/core-modules/billing/stripe/services/stripe-price.service';
import { type StripeProductService } from 'src/engine/core-modules/billing/stripe/services/stripe-product.service';
import { type StripeSubscriptionScheduleService } from 'src/engine/core-modules/billing/stripe/services/stripe-subscription-schedule.service';
import { type StripeSubscriptionService } from 'src/engine/core-modules/billing/stripe/services/stripe-subscription.service';
import { type SubscriptionWithSchedule } from 'src/engine/core-modules/billing/types/billing-subscription-with-schedule.type';
import { SubscriptionUpdateType } from 'src/engine/core-modules/billing/types/billing-subscription-update.type';
import { type PlanApplicationPrice } from 'src/engine/core-modules/billing/types/plan-application-billing.type';
import { buildApplicationStripeProductId } from 'src/engine/core-modules/billing/utils/build-application-stripe-product-id.util';
import { UserEntity } from 'src/engine/core-modules/user/user.entity';
import { fromUserEntityToFlat } from 'src/engine/core-modules/user/utils/from-user-entity-to-flat.util';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';

type StripeItem = { id: string; price: { id: string }; quantity: number };
type StripePhase = Stripe.SubscriptionScheduleUpdateParams.Phase;

const PER_MEMBER_PRICE: ApplicationBillingPrice = {
  universalIdentifier: '3a8e5f71-2c94-4d0b-8e63-9b1f7c2d5a46',
  label: 'Per member',
  type: 'RECURRING',
  billingPeriod: 'MONTHLY',
  amountCents: 200,
  per: 'WORKSPACE_MEMBER',
};

const BASE_PRODUCT_ID = 'prod_base_application_price_test';
const BASE_MONTH_PRICE_ID = 'price_base_application_price_test';
const BASE_SUBSCRIPTION_ITEM_ID = 'si_base_application_price_test';
const CREDIT_SUBSCRIPTION_ITEM_ID = 'si_resource_credit_test';
const CREDIT_PRICE_ID = 'price_resource_credit_test';
const PRO_BASE_PRODUCT_ID = 'prod_pro_base_application_price_test';
const PRO_BASE_MONTH_PRICE_ID = 'price_pro_base_application_price_test';
const PRO_CREDIT_PRODUCT_ID = 'prod_pro_credit_application_price_test';
const PRO_CREDIT_MONTH_PRICE_ID = 'price_pro_credit_application_price_test';
const SCHEDULE_ID = 'sub_sched_application_price_test';
const CURRENT_PERIOD_START = 1_800_000_000;
const CURRENT_PERIOD_END = 1_802_592_000;

const query = async <TRow>(
  sql: string,
  params: unknown[] = [],
): Promise<TRow[]> => globalThis.testDataSource.query(sql, params);

const insertMonthAndYearPrices = async ({
  stripeProductId,
  monthPriceId,
  monthAmountCents,
}: {
  stripeProductId: string;
  monthPriceId: string;
  monthAmountCents: number;
}) =>
  query(
    `INSERT INTO core."billingPrice"
       ("stripePriceId", "stripeProductId", active, currency, "taxBehavior",
        type, "billingScheme", "usageType", interval, "unitAmount", metadata)
     VALUES ($1, $3, true, 'usd', 'UNSPECIFIED', 'RECURRING', 'PER_UNIT', 'LICENSED', 'month', $4, '{}'),
            ($2, $3, true, 'usd', 'UNSPECIFIED', 'RECURRING', 'PER_UNIT', 'LICENSED', 'year', $5, '{}')`,
    [
      monthPriceId,
      `${monthPriceId}_year`,
      stripeProductId,
      monthAmountCents,
      monthAmountCents * 12,
    ],
  );

describe('Application price billing (integration)', () => {
  let workspaceId: string;
  let applicationUniversalIdentifier: string;
  let applicationStripeProductId: string;
  let applicationMonthPriceId: string;
  let billedSeats: number;
  let workspaceMemberCount: number;
  let billingSubscriptionId: string;
  let stripeItems: StripeItem[];
  let schedulePhases: StripePhase[] | undefined;
  let updateSubscriptionSpy: jest.SpyInstance;
  let spies: jest.SpyInstance[];

  const findStripeItem = (stripePriceId: string) =>
    stripeItems.find(({ price }) => price.id === stripePriceId);

  const notifyInstallationChanged = async () => {
    getAppProviderByClassName<ApplicationService>(
      'ApplicationService',
    ).emitInstallationChanged({
      universalIdentifier: applicationUniversalIdentifier,
      workspaceId,
    });

    await waitForAllJobsToFinish();
  };

  const setAcceptedBillingPrices = async (
    acceptedBillingPrices: ApplicationBillingPrice[],
  ) =>
    query(
      `UPDATE core."application" SET "acceptedBillingPrices" = $3::jsonb
       WHERE "universalIdentifier" = $1 AND "workspaceId" = $2`,
      [
        applicationUniversalIdentifier,
        workspaceId,
        JSON.stringify(acceptedBillingPrices),
      ],
    );

  const includePriceInPlan = async (
    planApplicationPrice: PlanApplicationPrice = {
      includedPerWorkspaceMember: 1,
    },
  ) =>
    query(
      `UPDATE core."billingProduct" SET metadata = metadata || $2::jsonb
       WHERE "stripeProductId" = $1`,
      [
        BASE_PRODUCT_ID,
        JSON.stringify({
          [`app:${applicationUniversalIdentifier}`]: JSON.stringify({
            prices: {
              [PER_MEMBER_PRICE.universalIdentifier]: planApplicationPrice,
            },
          }),
        }),
      ],
    );

  const setStripeSeats = (seats: number) => {
    stripeItems = stripeItems.map((item) =>
      item.id === BASE_SUBSCRIPTION_ITEM_ID
        ? { ...item, quantity: seats }
        : item,
    );
  };

  const findCheckoutLineItems = async () => {
    const createCheckoutSessionSpy = jest
      .spyOn(
        getAppProviderByClassName<StripeCheckoutService>(
          'StripeCheckoutService',
        ),
        'createCheckoutSession',
      )
      .mockResolvedValue({
        url: 'https://checkout.stripe.test/session',
      } as Stripe.Response<Stripe.Checkout.Session>);

    spies.push(createCheckoutSessionSpy);

    const billingPrices = await getCoreRepository<BillingPriceEntity>(
      BillingPriceEntity,
    ).find({
      where: [
        { stripePriceId: BASE_MONTH_PRICE_ID },
        { stripePriceId: CREDIT_PRICE_ID },
      ],
      relations: ['billingProduct'],
    });

    await getAppProviderByClassName<BillingPortalWorkspaceService>(
      'BillingPortalWorkspaceService',
    ).computeCheckoutSessionURL({
      user: fromUserEntityToFlat(
        await getCoreRepository<UserEntity>(UserEntity).findOneOrFail({
          where: { userWorkspaces: { workspaceId } },
        }),
      ),
      workspace: await getCoreRepository<WorkspaceEntity>(
        WorkspaceEntity,
      ).findOneByOrFail({ id: workspaceId }),
      billingPricesPerPlan: {
        baseProductPrices: billingPrices.filter(
          ({ stripePriceId }) => stripePriceId === BASE_MONTH_PRICE_ID,
        ),
        resourceCreditProductPrices: billingPrices.filter(
          ({ stripePriceId }) => stripePriceId === CREDIT_PRICE_ID,
        ),
      },
      plan: BillingPlanKey.PRO,
      isTrialLimitReached: true,
    });

    return createCheckoutSessionSpy.mock.calls[0][0]
      .stripeSubscriptionLineItems;
  };

  const findCheckoutApplicationLineItem = async () =>
    (await findCheckoutLineItems()).find(
      ({ price }) => price === applicationMonthPriceId,
    );

  const insertProPlanProducts = async () => {
    await query(
      `INSERT INTO core."billingProduct" ("stripeProductId", active, name, description, metadata)
       VALUES ($1, true, 'Pro', '', $2),
              ($3, true, 'Pro credits', '', $4)`,
      [
        PRO_BASE_PRODUCT_ID,
        JSON.stringify({
          productKey: 'BASE_PRODUCT',
          planKey: 'PRO',
          priceUsageBased: 'LICENSED',
        }),
        PRO_CREDIT_PRODUCT_ID,
        JSON.stringify({
          productKey: 'RESOURCE_CREDIT',
          planKey: 'PRO',
          priceUsageBased: 'LICENSED',
        }),
      ],
    );
    await insertMonthAndYearPrices({
      stripeProductId: PRO_BASE_PRODUCT_ID,
      monthPriceId: PRO_BASE_MONTH_PRICE_ID,
      monthAmountCents: 900,
    });
    await insertMonthAndYearPrices({
      stripeProductId: PRO_CREDIT_PRODUCT_ID,
      monthPriceId: PRO_CREDIT_MONTH_PRICE_ID,
      monthAmountCents: 1000,
    });
  };

  beforeEach(async () => {
    jest.useRealTimers();

    workspaceId = await getSeededBillingWorkspaceId();
    applicationUniversalIdentifier = randomUUID();
    applicationStripeProductId = buildApplicationStripeProductId({
      applicationUniversalIdentifier,
      price: PER_MEMBER_PRICE,
    });
    applicationMonthPriceId = `price_${applicationStripeProductId}`;

    const billingSubscriptionService =
      getAppProviderByClassName<BillingSubscriptionService>(
        'BillingSubscriptionService',
      );

    spies = [];

    schedulePhases = undefined;

    ({ subscriptionId: billingSubscriptionId } =
      await setupResourceCreditSubscription({
        workspaceId,
        periodStart: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
        periodEnd: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
        creditAmountMicro: 1_000_000,
      }));

    await query(
      `INSERT INTO core."billingProduct" ("stripeProductId", active, name, description, metadata)
       VALUES ($1, true, 'Pro', '', $2),
              ($3, true, 'Test Application - Per member', '', $4)`,
      [
        BASE_PRODUCT_ID,
        JSON.stringify({
          productKey: 'BASE_PRODUCT',
          planKey: 'PRO',
          priceUsageBased: 'LICENSED',
        }),
        applicationStripeProductId,
        JSON.stringify({
          productKey: 'APPLICATION',
          priceUsageBased: 'LICENSED',
        }),
      ],
    );
    await insertMonthAndYearPrices({
      stripeProductId: BASE_PRODUCT_ID,
      monthPriceId: BASE_MONTH_PRICE_ID,
      monthAmountCents: 900,
    });
    await insertMonthAndYearPrices({
      stripeProductId: applicationStripeProductId,
      monthPriceId: applicationMonthPriceId,
      monthAmountCents: PER_MEMBER_PRICE.amountCents,
    });
    await query(
      `INSERT INTO core."billingSubscriptionItem"
         ("billingSubscriptionId", "stripeSubscriptionId", "stripeProductId",
          "stripePriceId", "stripeSubscriptionItemId", quantity, metadata)
       VALUES ($1, $2, $3, $4, $5, 1, '{}')`,
      [
        billingSubscriptionId,
        TEST_STRIPE_SUBSCRIPTION_ID,
        BASE_PRODUCT_ID,
        BASE_MONTH_PRICE_ID,
        BASE_SUBSCRIPTION_ITEM_ID,
      ],
    );
    await query(
      `INSERT INTO core."application"
         ("universalIdentifier", "workspaceId", name, "sourceType", "sourcePath", version, "acceptedBillingPrices")
       VALUES ($1, $2, 'Test Application', 'npm', 'test-application-price', '1.0.0', $3::jsonb)`,
      [
        applicationUniversalIdentifier,
        workspaceId,
        JSON.stringify([PER_MEMBER_PRICE]),
      ],
    );

    const billingSeatService =
      getAppProviderByClassName<BillingSeatService>('BillingSeatService');

    workspaceMemberCount =
      await billingSeatService.countWorkspaceMembers(workspaceId);
    billedSeats =
      (await billingSeatService.computeCurrentBilledSeats(workspaceId)) ?? 0;

    stripeItems = [
      {
        id: BASE_SUBSCRIPTION_ITEM_ID,
        price: { id: BASE_MONTH_PRICE_ID },
        quantity: billedSeats - 1,
      },
      {
        id: CREDIT_SUBSCRIPTION_ITEM_ID,
        price: { id: CREDIT_PRICE_ID },
        quantity: 1,
      },
    ];

    const buildStripeSubscription = () =>
      ({
        id: TEST_STRIPE_SUBSCRIPTION_ID,
        items: {
          data: stripeItems.map((item) => ({
            ...item,
            current_period_end: CURRENT_PERIOD_END,
          })),
        },
      }) as unknown as SubscriptionWithSchedule;

    const stripeSubscriptionScheduleService =
      getAppProviderByClassName<StripeSubscriptionScheduleService>(
        'StripeSubscriptionScheduleService',
      );

    updateSubscriptionSpy = jest
      .spyOn(
        getAppProviderByClassName<StripeSubscriptionService>(
          'StripeSubscriptionService',
        ),
        'updateSubscription',
      )
      .mockImplementation(async (_stripeSubscriptionId, { items = [] }) => {
        for (const item of items) {
          if (item.deleted) {
            stripeItems = stripeItems.filter(({ id }) => id !== item.id);
            continue;
          }

          const existingItem = stripeItems.find(({ id }) => id === item.id);

          if (isDefined(existingItem)) {
            existingItem.price = { id: item.price ?? existingItem.price.id };
            existingItem.quantity = item.quantity ?? existingItem.quantity;
            continue;
          }

          stripeItems.push({
            id: `si_${randomUUID()}`,
            price: { id: item.price ?? '' },
            quantity: item.quantity ?? 1,
          });
        }

        return buildStripeSubscription();
      });

    spies = [
      updateSubscriptionSpy,
      jest
        .spyOn(stripeSubscriptionScheduleService, 'loadSubscriptionSchedule')
        .mockImplementation(async () => {
          const subscription = buildStripeSubscription();
          const [currentPhase, nextPhase] = schedulePhases ?? [];

          return isDefined(currentPhase) && isDefined(nextPhase)
            ? {
                subscription,
                schedule: {
                  id: SCHEDULE_ID,
                } as unknown as Stripe.SubscriptionSchedule,
                currentPhase:
                  currentPhase as unknown as Stripe.SubscriptionSchedule.Phase,
                nextPhase:
                  nextPhase as unknown as Stripe.SubscriptionSchedule.Phase,
              }
            : { subscription };
        }),
      jest
        .spyOn(stripeSubscriptionScheduleService, 'createSubscriptionSchedule')
        .mockImplementation(async () => {
          const currentPhase = {
            start_date: CURRENT_PERIOD_START,
            end_date: CURRENT_PERIOD_END,
            items: stripeItems.map(({ price, quantity }) => ({
              price: price.id,
              quantity,
            })),
          };

          schedulePhases = [currentPhase];

          return {
            schedule: {
              id: SCHEDULE_ID,
            } as unknown as Stripe.Response<Stripe.SubscriptionSchedule>,
            currentPhase:
              currentPhase as unknown as Stripe.SubscriptionSchedule.Phase,
          };
        }),
      jest
        .spyOn(stripeSubscriptionScheduleService, 'updateSchedule')
        .mockImplementation(async (_scheduleId, { phases }) => {
          schedulePhases = phases;

          return {
            id: SCHEDULE_ID,
          } as unknown as Stripe.Response<Stripe.SubscriptionSchedule>;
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
    await waitForAllJobsToFinish();
    spies.forEach((spy) => spy.mockRestore());

    await query(
      `DELETE FROM core."application" WHERE "universalIdentifier" = $1 AND "workspaceId" = $2`,
      [applicationUniversalIdentifier, workspaceId],
    );
    await query(
      `DELETE FROM core."billingSubscriptionItem" WHERE "stripeSubscriptionItemId" = $1`,
      [BASE_SUBSCRIPTION_ITEM_ID],
    );
    const stripeProductIds = [
      BASE_PRODUCT_ID,
      applicationStripeProductId,
      PRO_BASE_PRODUCT_ID,
      PRO_CREDIT_PRODUCT_ID,
    ];

    await query(
      `DELETE FROM core."billingPrice" WHERE "stripeProductId" = ANY($1)`,
      [stripeProductIds],
    );
    await query(
      `DELETE FROM core."billingProduct" WHERE "stripeProductId" = ANY($1)`,
      [stripeProductIds],
    );
  }, 120000);

  it('bills the price per member when the install completes and leaves seats untouched', async () => {
    await notifyInstallationChanged();

    expect(updateSubscriptionSpy).toHaveBeenCalledTimes(1);
    expect(updateSubscriptionSpy).toHaveBeenCalledWith(
      TEST_STRIPE_SUBSCRIPTION_ID,
      expect.objectContaining({
        proration_behavior: 'always_invoice',
        items: expect.arrayContaining([
          {
            id: BASE_SUBSCRIPTION_ITEM_ID,
            price: BASE_MONTH_PRICE_ID,
            quantity: billedSeats - 1,
          },
          { price: applicationMonthPriceId, quantity: workspaceMemberCount },
        ]),
      }),
    );
    expect(findStripeItem(applicationMonthPriceId)?.quantity).toBe(
      workspaceMemberCount,
    );
  }, 120000);

  it('leaves the subscription untouched when nothing changed since the last sync', async () => {
    await notifyInstallationChanged();
    await notifyInstallationChanged();

    expect(updateSubscriptionSpy).toHaveBeenCalledTimes(1);
  }, 120000);

  it('removes the application item once the installation has no accepted price left', async () => {
    await notifyInstallationChanged();
    await setAcceptedBillingPrices([]);
    await notifyInstallationChanged();

    expect(findStripeItem(applicationMonthPriceId)).toBeUndefined();
    expect(updateSubscriptionSpy).toHaveBeenLastCalledWith(
      TEST_STRIPE_SUBSCRIPTION_ID,
      expect.objectContaining({
        proration_behavior: 'create_prorations',
        items: expect.arrayContaining([
          expect.objectContaining({ deleted: true }),
        ]),
      }),
    );
  }, 120000);

  it('adds a newly installed application through an application sync rather than a seat update', async () => {
    await getAppProviderByClassName<BillingSubscriptionUpdateService>(
      'BillingSubscriptionUpdateService',
    ).syncSeats({ workspaceId });

    expect(updateSubscriptionSpy).toHaveBeenNthCalledWith(
      1,
      TEST_STRIPE_SUBSCRIPTION_ID,
      expect.objectContaining({
        items: expect.not.arrayContaining([
          expect.objectContaining({ price: applicationMonthPriceId }),
        ]),
      }),
    );

    await waitForAllJobsToFinish();

    expect(updateSubscriptionSpy).toHaveBeenLastCalledWith(
      TEST_STRIPE_SUBSCRIPTION_ID,
      expect.objectContaining({
        payment_behavior: 'error_if_incomplete',
        items: expect.arrayContaining([
          { price: applicationMonthPriceId, quantity: workspaceMemberCount },
        ]),
      }),
    );
  }, 120000);

  it('leaves the subscription unchanged when the application charge is declined', async () => {
    updateSubscriptionSpy.mockRejectedValueOnce(
      new Stripe.errors.StripeCardError({
        type: 'card_error',
        message: 'Your card was declined.',
      }),
    );

    const result =
      await getAppProviderByClassName<BillingSubscriptionUpdateService>(
        'BillingSubscriptionUpdateService',
      ).chargeApplications({ workspaceId });

    expect(result).toEqual({ isPaymentDeclined: true });
    expect(findStripeItem(applicationMonthPriceId)).toBeUndefined();
  }, 120000);

  it('does not bill a price the plan includes for every member', async () => {
    await includePriceInPlan();
    setStripeSeats(workspaceMemberCount);

    await notifyInstallationChanged();

    expect(updateSubscriptionSpy).not.toHaveBeenCalled();
    expect(findStripeItem(applicationMonthPriceId)).toBeUndefined();
  }, 120000);

  it('does not bill an included price for a member the seat sync has not billed yet', async () => {
    await includePriceInPlan();
    setStripeSeats(workspaceMemberCount - 1);

    await notifyInstallationChanged();

    expect(updateSubscriptionSpy).not.toHaveBeenCalled();
    expect(findStripeItem(applicationMonthPriceId)).toBeUndefined();
  }, 120000);

  it('bills only the quantity above what the plan includes per workspace', async () => {
    await includePriceInPlan({ includedPerWorkspace: 1 });

    await notifyInstallationChanged();

    expect(findStripeItem(applicationMonthPriceId)?.quantity).toBe(
      workspaceMemberCount - 1,
    );
  }, 120000);

  it('does not bill a price the plan fully includes', async () => {
    await includePriceInPlan({ isFullyIncluded: true });

    await notifyInstallationChanged();

    expect(updateSubscriptionSpy).not.toHaveBeenCalled();
    expect(findStripeItem(applicationMonthPriceId)).toBeUndefined();
  }, 120000);

  it('stops billing a price once the plan includes it', async () => {
    setStripeSeats(workspaceMemberCount);
    await notifyInstallationChanged();

    expect(findStripeItem(applicationMonthPriceId)?.quantity).toBe(
      workspaceMemberCount,
    );

    await includePriceInPlan();
    await notifyInstallationChanged();

    expect(findStripeItem(applicationMonthPriceId)).toBeUndefined();
  }, 120000);

  it('keeps an included price unbilled when the billed seats drop below the member count', async () => {
    await includePriceInPlan();
    setStripeSeats(workspaceMemberCount);
    await notifyInstallationChanged();

    expect(findStripeItem(applicationMonthPriceId)).toBeUndefined();

    await getAppProviderByClassName<BillingSubscriptionUpdateService>(
      'BillingSubscriptionUpdateService',
    ).updateSubscription(workspaceId, billingSubscriptionId, {
      type: SubscriptionUpdateType.QUANTITIES,
      newSeats: workspaceMemberCount - 1,
    });
    await waitForAllJobsToFinish();

    expect(findStripeItem(BASE_MONTH_PRICE_ID)?.quantity).toBe(
      workspaceMemberCount - 1,
    );
    expect(findStripeItem(applicationMonthPriceId)).toBeUndefined();
  }, 120000);

  it('bills an included price from the next phase of a downgrade to a plan without it', async () => {
    await query(
      `UPDATE core."billingProduct" SET metadata = metadata || '{"planKey": "ENTERPRISE"}'::jsonb
       WHERE "stripeProductId" = $1`,
      [BASE_PRODUCT_ID],
    );
    await insertProPlanProducts();
    await includePriceInPlan();
    setStripeSeats(workspaceMemberCount);
    await notifyInstallationChanged();

    await getAppProviderByClassName<BillingSubscriptionUpdateService>(
      'BillingSubscriptionUpdateService',
    ).updateSubscription(workspaceId, billingSubscriptionId, {
      type: SubscriptionUpdateType.PLAN,
      newPlan: BillingPlanKey.PRO,
    });
    await waitForAllJobsToFinish();

    const [currentPhase, nextPhase] = schedulePhases ?? [];

    expect(findStripeItem(applicationMonthPriceId)).toBeUndefined();
    expect(currentPhase?.items).toEqual(
      expect.not.arrayContaining([
        expect.objectContaining({ price: applicationMonthPriceId }),
      ]),
    );
    expect(nextPhase?.items).toEqual(
      expect.arrayContaining([
        { price: PRO_BASE_MONTH_PRICE_ID, quantity: workspaceMemberCount },
        { price: applicationMonthPriceId, quantity: workspaceMemberCount },
      ]),
    );
  }, 120000);

  it('bills the price per member at checkout when the plan does not include it', async () => {
    expect(await findCheckoutApplicationLineItem()).toEqual({
      price: applicationMonthPriceId,
      quantity: workspaceMemberCount,
    });
  }, 120000);

  it('leaves a price the plan includes for every member out of the checkout', async () => {
    await includePriceInPlan();

    expect(await findCheckoutApplicationLineItem()).toBeUndefined();
  }, 120000);

  describe('with terms set per plan', () => {
    const PRO_AMOUNT_CENTS = 500;
    let proAmountStripeProductId: string;
    let proAmountMonthPriceId: string;

    const setPlanOverrides = (
      planOverrides: ApplicationBillingPrice['planOverrides'],
    ) => setAcceptedBillingPrices([{ ...PER_MEMBER_PRICE, planOverrides }]);

    beforeEach(async () => {
      proAmountStripeProductId = buildApplicationStripeProductId({
        applicationUniversalIdentifier,
        price: { ...PER_MEMBER_PRICE, amountCents: PRO_AMOUNT_CENTS },
      });
      proAmountMonthPriceId = `price_${proAmountStripeProductId}`;

      await query(
        `INSERT INTO core."billingProduct" ("stripeProductId", active, name, description, metadata)
         VALUES ($1, true, 'Test Application - Per member', '', $2)`,
        [
          proAmountStripeProductId,
          JSON.stringify({
            productKey: 'APPLICATION',
            priceUsageBased: 'LICENSED',
            applicationUniversalIdentifier,
            applicationPriceUniversalIdentifier:
              PER_MEMBER_PRICE.universalIdentifier,
          }),
        ],
      );
      await insertMonthAndYearPrices({
        stripeProductId: proAmountStripeProductId,
        monthPriceId: proAmountMonthPriceId,
        monthAmountCents: PRO_AMOUNT_CENTS,
      });
    });

    afterEach(async () => {
      await query(
        `DELETE FROM core."billingPrice" WHERE "stripeProductId" = $1`,
        [proAmountStripeProductId],
      );
      await query(
        `DELETE FROM core."billingProduct" WHERE "stripeProductId" = $1`,
        [proAmountStripeProductId],
      );
    });

    it('bills the amount set for the plan of the workspace instead of the accepted one', async () => {
      await setPlanOverrides({ PRO: { amountCents: PRO_AMOUNT_CENTS } });
      await notifyInstallationChanged();

      expect(findStripeItem(proAmountMonthPriceId)?.quantity).toBe(
        workspaceMemberCount,
      );
      expect(findStripeItem(applicationMonthPriceId)).toBeUndefined();
    }, 120000);

    it('bills only the units above the free units of the plan', async () => {
      await setPlanOverrides({
        PRO: { amountCents: PRO_AMOUNT_CENTS, freeQuantity: 1 },
      });
      await notifyInstallationChanged();

      expect(findStripeItem(proAmountMonthPriceId)?.quantity).toBe(
        workspaceMemberCount - 1,
      );
    }, 120000);

    it('does not bill a price on a plan whose amount is 0', async () => {
      await setPlanOverrides({ PRO: { amountCents: 0 } });
      await notifyInstallationChanged();

      expect(updateSubscriptionSpy).not.toHaveBeenCalled();
      expect(findStripeItem(applicationMonthPriceId)).toBeUndefined();
    }, 120000);

    it('bills the accepted amount on a plan the price has no terms for', async () => {
      await setPlanOverrides({ ENTERPRISE: { amountCents: PRO_AMOUNT_CENTS } });
      await notifyInstallationChanged();

      expect(findStripeItem(applicationMonthPriceId)?.quantity).toBe(
        workspaceMemberCount,
      );
      expect(findStripeItem(proAmountMonthPriceId)).toBeUndefined();
    }, 120000);

    it('keeps the item billed at the plan amount through a seat update', async () => {
      await setPlanOverrides({ PRO: { amountCents: PRO_AMOUNT_CENTS } });
      await notifyInstallationChanged();

      await getAppProviderByClassName<BillingSubscriptionUpdateService>(
        'BillingSubscriptionUpdateService',
      ).updateSubscription(workspaceId, billingSubscriptionId, {
        type: SubscriptionUpdateType.QUANTITIES,
        newSeats: billedSeats,
      });
      await waitForAllJobsToFinish();

      expect(findStripeItem(BASE_MONTH_PRICE_ID)?.quantity).toBe(billedSeats);
      expect(findStripeItem(proAmountMonthPriceId)?.quantity).toBe(
        workspaceMemberCount,
      );
      expect(
        updateSubscriptionSpy.mock.calls.flatMap(([, { items = [] }]) => items),
      ).not.toContainEqual(expect.objectContaining({ deleted: true }));
    }, 120000);

    it('switches to the amount of the new plan from the next phase of a downgrade', async () => {
      await query(
        `UPDATE core."billingProduct" SET metadata = metadata || '{"planKey": "ENTERPRISE"}'::jsonb
         WHERE "stripeProductId" = $1`,
        [BASE_PRODUCT_ID],
      );
      await insertProPlanProducts();
      await setPlanOverrides({ PRO: { amountCents: PRO_AMOUNT_CENTS } });
      await notifyInstallationChanged();

      await getAppProviderByClassName<BillingSubscriptionUpdateService>(
        'BillingSubscriptionUpdateService',
      ).updateSubscription(workspaceId, billingSubscriptionId, {
        type: SubscriptionUpdateType.PLAN,
        newPlan: BillingPlanKey.PRO,
      });
      await waitForAllJobsToFinish();

      const [currentPhase, nextPhase] = schedulePhases ?? [];

      expect(currentPhase?.items).toEqual(
        expect.arrayContaining([
          { price: applicationMonthPriceId, quantity: workspaceMemberCount },
        ]),
      );
      expect(nextPhase?.items).toEqual(
        expect.arrayContaining([
          { price: proAmountMonthPriceId, quantity: workspaceMemberCount },
        ]),
      );
      expect(nextPhase?.items).toEqual(
        expect.not.arrayContaining([
          expect.objectContaining({ price: applicationMonthPriceId }),
        ]),
      );
    }, 120000);

    it('creates the catalog product of a plan amount billed for the first time', async () => {
      await query(
        `DELETE FROM core."billingPrice" WHERE "stripeProductId" = $1`,
        [proAmountStripeProductId],
      );
      await query(
        `DELETE FROM core."billingProduct" WHERE "stripeProductId" = $1`,
        [proAmountStripeProductId],
      );

      const createPriceSpy = jest
        .spyOn(
          getAppProviderByClassName<StripePriceService>('StripePriceService'),
          'createPrice',
        )
        .mockImplementation(
          async ({ product, unit_amount, recurring }) =>
            ({
              id: `price_${product}_${recurring?.interval}`,
              active: true,
              product,
              currency: 'usd',
              nickname: null,
              tax_behavior: 'unspecified',
              type: 'recurring',
              billing_scheme: 'per_unit',
              unit_amount_decimal: null,
              unit_amount,
              transform_quantity: null,
              recurring: {
                interval: recurring?.interval,
                usage_type: 'licensed',
              },
              metadata: {},
            }) as unknown as Stripe.Price,
        );

      spies.push(
        createPriceSpy,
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
                active: true,
                description: '',
                images: [],
                marketing_features: [],
                default_price: null,
                unit_label: null,
                url: null,
                tax_code: null,
                metadata,
              }) as unknown as Stripe.Product,
          ),
        jest
          .spyOn(
            getAppProviderByClassName<StripePriceService>('StripePriceService'),
            'getPricesByProductId',
          )
          .mockImplementation(async () => []),
      );

      await setPlanOverrides({ PRO: { amountCents: PRO_AMOUNT_CENTS } });
      await notifyInstallationChanged();

      expect(
        createPriceSpy.mock.calls.map(
          ([{ product, unit_amount, recurring }]) => ({
            product,
            unit_amount,
            interval: recurring?.interval,
          }),
        ),
      ).toEqual(
        expect.arrayContaining([
          {
            product: proAmountStripeProductId,
            unit_amount: PRO_AMOUNT_CENTS,
            interval: 'month',
          },
          {
            product: proAmountStripeProductId,
            unit_amount: PRO_AMOUNT_CENTS * 12,
            interval: 'year',
          },
        ]),
      );
      expect(createPriceSpy).toHaveBeenCalledTimes(2);
      expect(
        findStripeItem(`price_${proAmountStripeProductId}_month`)?.quantity,
      ).toBe(workspaceMemberCount);
      expect(findStripeItem(applicationMonthPriceId)).toBeUndefined();
    }, 120000);

    it('bills the amount set for the plan at checkout', async () => {
      await setPlanOverrides({ PRO: { amountCents: PRO_AMOUNT_CENTS } });

      expect(await findCheckoutLineItems()).toContainEqual({
        price: proAmountMonthPriceId,
        quantity: workspaceMemberCount,
      });
    }, 120000);
  });

  it('repairs the catalog entry of a subscribed application item instead of removing it', async () => {
    await notifyInstallationChanged();
    await query(`DELETE FROM core."billingPrice" WHERE "stripePriceId" = $1`, [
      `${applicationMonthPriceId}_year`,
    ]);

    const stripeProductService =
      getAppProviderByClassName<StripeProductService>('StripeProductService');
    const stripePriceService =
      getAppProviderByClassName<StripePriceService>('StripePriceService');

    const buildStripePrice = ({
      id,
      interval,
      unitAmount,
    }: {
      id: string;
      interval: 'month' | 'year';
      unitAmount: number;
    }) =>
      ({
        id,
        active: true,
        product: applicationStripeProductId,
        currency: 'usd',
        nickname: null,
        tax_behavior: 'unspecified',
        type: 'recurring',
        billing_scheme: 'per_unit',
        unit_amount_decimal: null,
        unit_amount: unitAmount,
        transform_quantity: null,
        recurring: { interval, usage_type: 'licensed' },
        metadata: {},
      }) as unknown as Stripe.Price;

    const createPriceSpy = jest
      .spyOn(stripePriceService, 'createPrice')
      .mockImplementation(async () =>
        buildStripePrice({
          id: `${applicationMonthPriceId}_year`,
          interval: 'year',
          unitAmount: PER_MEMBER_PRICE.amountCents * 12,
        }),
      );

    spies.push(
      createPriceSpy,
      jest.spyOn(stripeProductService, 'getOrCreateProduct').mockImplementation(
        async () =>
          ({
            id: applicationStripeProductId,
            name: 'Test Application - Per member',
            active: true,
            description: '',
            images: [],
            marketing_features: [],
            default_price: null,
            unit_label: null,
            url: null,
            tax_code: null,
            metadata: {
              productKey: 'APPLICATION',
              priceUsageBased: 'LICENSED',
            },
          }) as unknown as Stripe.Product,
      ),
      jest
        .spyOn(stripePriceService, 'getPricesByProductId')
        .mockImplementation(async () => [
          buildStripePrice({
            id: applicationMonthPriceId,
            interval: 'month',
            unitAmount: PER_MEMBER_PRICE.amountCents,
          }),
        ]),
    );

    await getAppProviderByClassName<BillingSubscriptionUpdateService>(
      'BillingSubscriptionUpdateService',
    ).syncApplications({ workspaceId });

    expect(createPriceSpy).toHaveBeenCalledTimes(1);
    expect(updateSubscriptionSpy).toHaveBeenCalledTimes(1);
    expect(findStripeItem(applicationMonthPriceId)?.quantity).toBe(
      workspaceMemberCount,
    );
  }, 120000);
});
