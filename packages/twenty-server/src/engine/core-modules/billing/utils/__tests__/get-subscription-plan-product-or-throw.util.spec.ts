/* @license Enterprise */

import { BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';
import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { getSubscriptionPlanProductOrThrow } from 'src/engine/core-modules/billing/utils/get-subscription-plan-product-or-throw.util';

const buildItem = ({
  productKey,
  planKey,
}: {
  productKey: BillingProductKey;
  planKey: BillingPlanKey;
}) => ({ billingProduct: { metadata: { productKey, planKey } } });

const RESOURCE_CREDIT_ITEM = buildItem({
  productKey: BillingProductKey.RESOURCE_CREDIT,
  planKey: BillingPlanKey.PRO,
});

describe('getSubscriptionPlanProductOrThrow', () => {
  it('returns the product of the full seat item', () => {
    const fullSeatItem = buildItem({
      productKey: BillingProductKey.FULL_SEAT,
      planKey: BillingPlanKey.ENTERPRISE,
    });

    expect(
      getSubscriptionPlanProductOrThrow({
        billingSubscriptionItems: [RESOURCE_CREDIT_ITEM, fullSeatItem],
      }),
    ).toBe(fullSeatItem.billingProduct);
  });

  it('throws when the subscription has no full seat item', () => {
    expect(() =>
      getSubscriptionPlanProductOrThrow({
        billingSubscriptionItems: [RESOURCE_CREDIT_ITEM],
      }),
    ).toThrow('Subscription has no plan product');
  });
});
