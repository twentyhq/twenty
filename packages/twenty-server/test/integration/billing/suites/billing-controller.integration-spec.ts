import request from 'supertest';
import { createMockStripeEntitlementUpdatedData } from 'test/integration/billing/utils/create-mock-stripe-entitlement-updated-data.util';
import { createMockStripePriceCreatedData } from 'test/integration/billing/utils/create-mock-stripe-price-created-data.util';
import { createMockStripeProductUpdatedData } from 'test/integration/billing/utils/create-mock-stripe-product-updated-data.util';
import { createMockStripeSubscriptionCreatedData } from 'test/integration/billing/utils/create-mock-stripe-subscription-created-data.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type StripeSubscriptionScheduleService } from 'src/engine/core-modules/billing/stripe/services/stripe-subscription-schedule.service';
import { type StripeSubscriptionService } from 'src/engine/core-modules/billing/stripe/services/stripe-subscription.service';
import { type SubscriptionWithSchedule } from 'src/engine/core-modules/billing/types/billing-subscription-with-schedule.type';

const client = request(`http://localhost:${APP_PORT}`);

describe('BillingController (integration)', () => {
  it('should handle product.updated and price.created webhook events', async () => {
    const productUpdatedPayload = {
      type: 'product.updated',
      data: createMockStripeProductUpdatedData(),
    };
    const priceCreatedPayload = {
      type: 'price.created',
      data: createMockStripePriceCreatedData(),
    };

    await client
      .post('/webhooks/stripe')
      .set('Authorization', `Bearer ${APPLE_JANE_ADMIN_ACCESS_TOKEN}`)
      .set('stripe-signature', 'correct-signature')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify(productUpdatedPayload))
      .expect(200)
      .then((res) => {
        expect(res.body.stripeProductId).toBeDefined();
      });

    await client
      .post('/webhooks/stripe')
      .set('Authorization', `Bearer ${APPLE_JANE_ADMIN_ACCESS_TOKEN}`)
      .set('stripe-signature', 'correct-signature')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify(priceCreatedPayload))
      .expect(200)
      .then((res) => {
        expect(res.body.stripePriceId).toBeDefined();
      });
  });
  it('should handle subscription.created webhook event', async () => {
    const subscriptionCreatedPayload = {
      type: 'customer.subscription.created',
      data: createMockStripeSubscriptionCreatedData(),
    };
    const entitlementUpdatedPayload = {
      type: 'entitlements.active_entitlement_summary.updated',
      data: createMockStripeEntitlementUpdatedData(),
    };

    await client
      .post('/webhooks/stripe')
      .set('Authorization', `Bearer ${APPLE_JANE_ADMIN_ACCESS_TOKEN}`)
      .set('stripe-signature', 'correct-signature')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify(subscriptionCreatedPayload))
      .expect(200)
      .then((res) => {
        expect(res.body.stripeSubscriptionId).toBeDefined();
        expect(res.body.stripeCustomerId).toBeDefined();
      });

    await client
      .post('/webhooks/stripe')
      .set('Authorization', `Bearer ${APPLE_JANE_ADMIN_ACCESS_TOKEN}`)
      .set('stripe-signature', 'correct-signature')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify(entitlementUpdatedPayload))
      .expect(200)
      .then((res) => {
        expect(res.body.stripeEntitlementCustomerId).toBeDefined();
      });
  });

  it.each([
    ['the subscription does not record it', {}, 1],
    ['the plan changed before the first event', { recorded: 2 }, 2],
  ])(
    'keeps what the plan included when the customer subscribed and %s',
    async (_, { recorded }: { recorded?: number }, expectedInclusion) => {
      const applicationKey = 'app:5d1c7e90-3a4b-4f62-8e19-c0b7a2d4f683';
      const buildInclusion = (includedPerWorkspace: number) =>
        JSON.stringify({
          prices: {
            'b7e41d08-2a93-4f5c-8d16-0c9e3b5a7f21': { includedPerWorkspace },
          },
        });
      const subscriptionData = createMockStripeSubscriptionCreatedData();

      if (recorded !== undefined) {
        Object.assign(subscriptionData.object.metadata, {
          appInclusionsPlan: 'PRO',
          [applicationKey]: buildInclusion(recorded),
        });
      }

      const stripeSubscriptionId = subscriptionData.object.id;
      const stripeProductId = subscriptionData.object.items.data[0].price
        .product as string;
      const spies = [
        jest
          .spyOn(
            getAppProviderByClassName<StripeSubscriptionScheduleService>(
              'StripeSubscriptionScheduleService',
            ),
            'listCustomerNotEndedSubscriptionsWithSchedule',
          )
          .mockResolvedValue([
            subscriptionData.object as SubscriptionWithSchedule,
          ]),
        jest
          .spyOn(
            getAppProviderByClassName<StripeSubscriptionService>(
              'StripeSubscriptionService',
            ),
            'updateSubscription',
          )
          .mockResolvedValue(subscriptionData.object),
      ];

      const saveBaseProduct = async (inclusion: string) =>
        global.testDataSource.query(
          `INSERT INTO core."billingProduct" ("stripeProductId", active, name, description, metadata)
         VALUES ($1, true, 'Pro', '', $2)
         ON CONFLICT ("stripeProductId") DO UPDATE SET metadata = EXCLUDED.metadata`,
          [
            stripeProductId,
            JSON.stringify({
              productKey: 'BASE_PRODUCT',
              planKey: 'PRO',
              priceUsageBased: 'LICENSED',
              [applicationKey]: inclusion,
            }),
          ],
        );
      const receiveSubscriptionEvent = async (type: string) => {
        await client
          .post('/webhooks/stripe')
          .set('Authorization', `Bearer ${APPLE_JANE_ADMIN_ACCESS_TOKEN}`)
          .set('stripe-signature', 'correct-signature')
          .set('Content-Type', 'application/json')
          .send(JSON.stringify({ type, data: subscriptionData }))
          .expect(200);

        const [subscription] = await global.testDataSource.query(
          `SELECT "planApplicationBilling" FROM core."billingSubscription" WHERE "stripeSubscriptionId" = $1`,
          [stripeSubscriptionId],
        );

        return subscription.planApplicationBilling;
      };

      await global.testDataSource.query(
        `DELETE FROM core."billingSubscription" WHERE "stripeSubscriptionId" = $1`,
        [stripeSubscriptionId],
      );

      try {
        const expected = {
          planKey: 'PRO',
          metadata: { [applicationKey]: buildInclusion(expectedInclusion) },
        };

        await saveBaseProduct(buildInclusion(1));

        expect(
          await receiveSubscriptionEvent('customer.subscription.created'),
        ).toEqual(expected);

        await saveBaseProduct(buildInclusion(3));

        expect(
          await receiveSubscriptionEvent('customer.subscription.updated'),
        ).toEqual(expected);
      } finally {
        spies.forEach((spy) => spy.mockRestore());
        await global.testDataSource.query(
          `DELETE FROM core."billingSubscriptionItem" WHERE "stripeProductId" = $1`,
          [stripeProductId],
        );
        await global.testDataSource.query(
          `DELETE FROM core."billingProduct" WHERE "stripeProductId" = $1`,
          [stripeProductId],
        );
      }
    },
  );

  it('should handle entitlements.active_entitlement_summary.updated when the subscription is not found', async () => {
    const entitlementUpdatedPayload = {
      type: 'entitlements.active_entitlement_summary.updated',
      data: createMockStripeEntitlementUpdatedData({
        customer: 'new_customer',
      }),
    };

    await client
      .post('/webhooks/stripe')
      .set('Authorization', `Bearer ${APPLE_JANE_ADMIN_ACCESS_TOKEN}`)
      .set('stripe-signature', 'correct-signature')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify(entitlementUpdatedPayload))
      .expect(404);
  });

  it('should reject webhook with invalid signature', async () => {
    const entitlementUpdatedPayload = {
      type: 'customer.entitlement.created',
      data: {
        object: {
          id: 'ent_test123',
        },
      },
    };

    await client
      .post('/webhooks/stripe')
      .set('Authorization', `Bearer ${APPLE_JANE_ADMIN_ACCESS_TOKEN}`)
      .set('stripe-signature', 'invalid-signature')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify(entitlementUpdatedPayload))
      .expect(500);
  });
});
