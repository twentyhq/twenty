/* @license Enterprise */

import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { getSubscriptionPlanProduct } from 'src/engine/core-modules/billing/utils/get-subscription-plan-product.util';

const buildItem = (productKey: BillingProductKey) => ({
  billingProduct: { metadata: { productKey } },
});

describe('getSubscriptionPlanProduct', () => {
  it.each([BillingProductKey.FULL_SEAT, BillingProductKey.BASE_PRODUCT])(
    'returns the product of the full seat item on the %s key',
    (productKey) => {
      const fullSeatItem = buildItem(productKey);

      expect(
        getSubscriptionPlanProduct([
          buildItem(BillingProductKey.RESOURCE_CREDIT),
          buildItem(BillingProductKey.APPLICATION),
          fullSeatItem,
        ]),
      ).toBe(fullSeatItem.billingProduct);
    },
  );

  it('returns undefined when no item is a full seat', () => {
    expect(
      getSubscriptionPlanProduct([
        buildItem(BillingProductKey.RESOURCE_CREDIT),
      ]),
    ).toBeUndefined();
  });
});
