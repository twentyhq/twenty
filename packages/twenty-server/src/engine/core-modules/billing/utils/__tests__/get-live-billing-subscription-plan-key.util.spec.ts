import { type BillingSubscriptionEntity } from 'src/engine/core-modules/billing/entities/billing-subscription.entity';
import { BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';
import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { SubscriptionStatus } from 'src/engine/core-modules/billing/enums/billing-subscription-status.enum';
import { getLiveBillingSubscriptionPlanKey } from 'src/engine/core-modules/billing/utils/get-live-billing-subscription-plan-key.util';

const buildBillingSubscription = ({
  status,
  products,
}: {
  status: SubscriptionStatus;
  products: { productKey: BillingProductKey; planKey?: BillingPlanKey }[];
}) =>
  ({
    status,
    billingSubscriptionItems: products.map((metadata) => ({
      billingProduct: { metadata },
    })),
  }) as Pick<BillingSubscriptionEntity, 'status' | 'billingSubscriptionItems'>;

const ORGANIZATION_V2_PRODUCTS = [
  {
    productKey: BillingProductKey.RESOURCE_CREDIT,
    planKey: BillingPlanKey.ORGANIZATION_V2,
  },
  {
    productKey: BillingProductKey.BASE_PRODUCT,
    planKey: BillingPlanKey.ORGANIZATION_V2,
  },
];

describe('getLiveBillingSubscriptionPlanKey', () => {
  it.each([
    SubscriptionStatus.Active,
    SubscriptionStatus.Trialing,
    SubscriptionStatus.PastDue,
  ])('returns the base product plan of a %s subscription', (status) => {
    expect(
      getLiveBillingSubscriptionPlanKey(
        buildBillingSubscription({
          status,
          products: ORGANIZATION_V2_PRODUCTS,
        }),
      ),
    ).toBe(BillingPlanKey.ORGANIZATION_V2);
  });

  it.each([
    SubscriptionStatus.Canceled,
    SubscriptionStatus.Unpaid,
    SubscriptionStatus.Incomplete,
    SubscriptionStatus.IncompleteExpired,
    SubscriptionStatus.Paused,
  ])('returns no plan for a %s subscription', (status) => {
    expect(
      getLiveBillingSubscriptionPlanKey(
        buildBillingSubscription({
          status,
          products: ORGANIZATION_V2_PRODUCTS,
        }),
      ),
    ).toBeUndefined();
  });

  it('reads the plan from the base product, not from another product of the subscription', () => {
    expect(
      getLiveBillingSubscriptionPlanKey(
        buildBillingSubscription({
          status: SubscriptionStatus.Active,
          products: [
            {
              productKey: BillingProductKey.RESOURCE_CREDIT,
              planKey: BillingPlanKey.ENTERPRISE_V2,
            },
            {
              productKey: BillingProductKey.BASE_PRODUCT,
              planKey: BillingPlanKey.PRO_V2,
            },
          ],
        }),
      ),
    ).toBe(BillingPlanKey.PRO_V2);
  });

  it('returns no plan when the subscription has no base product', () => {
    expect(
      getLiveBillingSubscriptionPlanKey(
        buildBillingSubscription({
          status: SubscriptionStatus.Active,
          products: [
            {
              productKey: BillingProductKey.RESOURCE_CREDIT,
              planKey: BillingPlanKey.ORGANIZATION_V2,
            },
          ],
        }),
      ),
    ).toBeUndefined();
  });

  it('returns no plan without a subscription', () => {
    expect(getLiveBillingSubscriptionPlanKey(undefined)).toBeUndefined();
  });
});
