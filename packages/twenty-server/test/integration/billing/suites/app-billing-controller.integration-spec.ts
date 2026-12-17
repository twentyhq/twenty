import { addMonths, startOfMonth } from 'date-fns';
import {
  refreshCurrentBillingSubscription,
  TEST_STRIPE_SUBSCRIPTION_ID,
} from 'test/integration/billing/utils/billing-credit-fixtures.util';
import { findManyApplications } from 'test/integration/graphql/utils/find-many-applications.util';
import {
  APPLICATION_ONLY_REST_REQUEST_FACTORIES,
  makeApplicationOnlyRestRequest,
} from 'test/integration/metadata/suites/application/utils/application-only-endpoint-request-factories.util';
import { generateAppleAdminApplicationTokenPair } from 'test/integration/utils/generate-apple-admin-application-token-pair.util';
import { generateApplicationTokenPair } from 'test/integration/utils/generate-application-token-pair.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { CREDIT_UNAVAILABLE_REASONS } from 'twenty-shared/application-runtime';
import { isDefined } from 'twenty-shared/utils';

import { type AppBillingService } from 'src/engine/core-modules/billing/app-billing/app-billing.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';

const BASE_PRODUCT_ID = 'prod_base_app_billing_subscription_test';
const BASE_SUBSCRIPTION_ITEM_ID = 'si_base_app_billing_subscription_test';
const SEATS = 3;
const PERIOD_START = startOfMonth(new Date());
const PERIOD_END = addMonths(PERIOD_START, 1);

const query = <TRow>(sql: string, params: unknown[] = []): Promise<TRow[]> =>
  globalThis.testDataSource.query(sql, params);

describe('AppBillingController (integration)', () => {
  let applicationId: string;
  let applicationToken: string;
  let userBoundApplicationToken: string;

  beforeAll(async () => {
    const { data } = await findManyApplications({ expectToFail: false });

    const standardApplication = data.findManyApplications.find(
      (application) =>
        application.universalIdentifier ===
        TWENTY_STANDARD_APPLICATION.universalIdentifier,
    );

    if (!isDefined(standardApplication)) {
      throw new Error('The standard application is not installed');
    }

    applicationId = standardApplication.id;

    const tokenPair = await generateApplicationTokenPair({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationId,
    });

    applicationToken = tokenPair.applicationAccessToken.token;

    const userBoundTokenPair = await generateAppleAdminApplicationTokenPair({
      applicationId,
    });

    userBoundApplicationToken = userBoundTokenPair.applicationAccessToken.token;
  });

  it('tells the calling application whether credits are available', async () => {
    const response = await makeApplicationOnlyRestRequest(
      APPLICATION_ONLY_REST_REQUEST_FACTORIES['GET /app/billing/credits'](),
      applicationToken,
    );

    expect(response.status).toBe(200);
    expect([
      { hasAvailableCredits: true },
      ...CREDIT_UNAVAILABLE_REASONS.map((reason) => ({
        hasAvailableCredits: false,
        reason,
      })),
    ]).toContainEqual(response.body);
  });

  describe('subscription', () => {
    const expectedSubscription = {
      planKey: 'ORGANIZATION_V2',
      isTrialing: false,
      seats: SEATS,
      currentPeriodStart: PERIOD_START.toISOString(),
      currentPeriodEnd: PERIOD_END.toISOString(),
    };

    beforeAll(async () => {
      await query(
        `UPDATE core."billingSubscription"
         SET status = 'active', "currentPeriodStart" = $2, "currentPeriodEnd" = $3,
             "currentPeriodMaxSeats" = NULL
         WHERE "workspaceId" = $1 AND "stripeSubscriptionId" = $4`,
        [
          SEED_APPLE_WORKSPACE_ID,
          PERIOD_START,
          PERIOD_END,
          TEST_STRIPE_SUBSCRIPTION_ID,
        ],
      );
      await query(
        `INSERT INTO core."billingProduct"
           ("stripeProductId", active, name, description, metadata)
         VALUES ($1, true, 'Organization', '', $2)`,
        [
          BASE_PRODUCT_ID,
          JSON.stringify({
            productKey: 'BASE_PRODUCT',
            planKey: 'ORGANIZATION_V2',
            priceUsageBased: 'LICENSED',
          }),
        ],
      );
      await query(
        `INSERT INTO core."billingSubscriptionItem"
           ("billingSubscriptionId", "stripeSubscriptionId", "stripeProductId",
            "stripePriceId", "stripeSubscriptionItemId", quantity)
         SELECT id, "stripeSubscriptionId", $2, 'price_unused', $3, $4
         FROM core."billingSubscription"
         WHERE "workspaceId" = $1 AND "stripeSubscriptionId" = $5`,
        [
          SEED_APPLE_WORKSPACE_ID,
          BASE_PRODUCT_ID,
          BASE_SUBSCRIPTION_ITEM_ID,
          SEATS,
          TEST_STRIPE_SUBSCRIPTION_ID,
        ],
      );
      await refreshCurrentBillingSubscription(SEED_APPLE_WORKSPACE_ID);
    });

    afterAll(async () => {
      await query(
        `DELETE FROM core."billingSubscriptionItem" WHERE "stripeSubscriptionItemId" = $1`,
        [BASE_SUBSCRIPTION_ITEM_ID],
      );
      await query(
        `DELETE FROM core."billingProduct" WHERE "stripeProductId" = $1`,
        [BASE_PRODUCT_ID],
      );
      await refreshCurrentBillingSubscription(SEED_APPLE_WORKSPACE_ID);
    });

    it('returns the workspace subscription to the calling application', async () => {
      const response = await makeApplicationOnlyRestRequest(
        APPLICATION_ONLY_REST_REQUEST_FACTORIES[
          'GET /app/billing/subscription'
        ](),
        applicationToken,
      );

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ subscription: expectedSubscription });
    });

    it('returns it to a user-bound application token, as front components carry', async () => {
      const response = await makeApplicationOnlyRestRequest(
        APPLICATION_ONLY_REST_REQUEST_FACTORIES[
          'GET /app/billing/subscription'
        ](),
        userBoundApplicationToken,
      );

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ subscription: expectedSubscription });
    });
  });

  it('records a charge for the calling application', async () => {
    const emitChargeEventSpy = jest.spyOn(
      getAppProviderByClassName<AppBillingService>('AppBillingService'),
      'emitChargeEvent',
    );

    try {
      const response = await makeApplicationOnlyRestRequest(
        APPLICATION_ONLY_REST_REQUEST_FACTORIES['POST /app/billing/charge'](),
        applicationToken,
      );

      expect(response.status).toBe(204);
      expect(emitChargeEventSpy).toHaveBeenCalledTimes(1);
      expect(emitChargeEventSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          workspaceId: SEED_APPLE_WORKSPACE_ID,
          applicationId,
        }),
      );
    } finally {
      emitChargeEventSpy.mockRestore();
    }
  });

  it('refuses a charge made with a user-bound application token', async () => {
    const emitChargeEventSpy = jest.spyOn(
      getAppProviderByClassName<AppBillingService>('AppBillingService'),
      'emitChargeEvent',
    );

    try {
      const response = await makeApplicationOnlyRestRequest(
        APPLICATION_ONLY_REST_REQUEST_FACTORIES['POST /app/billing/charge'](),
        userBoundApplicationToken,
      );

      expect(response.status).toBe(403);
      expect(emitChargeEventSpy).not.toHaveBeenCalled();
    } finally {
      emitChargeEventSpy.mockRestore();
    }
  });
});
