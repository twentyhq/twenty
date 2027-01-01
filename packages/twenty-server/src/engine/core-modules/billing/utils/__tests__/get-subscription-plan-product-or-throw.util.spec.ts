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
  it.each([BillingProductKey.FULL_SEAT, BillingProductKey.BASE_PRODUCT])(
    'returns the product of the full seat item on the %s key',
    (productKey) => {
      const fullSeatItem = buildItem({
        productKey,
        planKey: BillingPlanKey.ENTERPRISE,
      });

      expect(
        getSubscriptionPlanProductOrThrow({
          billingSubscriptionItems: [RESOURCE_CREDIT_ITEM, fullSeatItem],
        }),
      ).toBe(fullSeatItem.billingProduct);
    },
  );

  it('throws when the subscription has no full seat item', () => {
    expect(() =>
      getSubscriptionPlanProductOrThrow({
        billingSubscriptionItems: [RESOURCE_CREDIT_ITEM],
      }),
    ).toThrow('Subscription has no plan product');
  });
});
