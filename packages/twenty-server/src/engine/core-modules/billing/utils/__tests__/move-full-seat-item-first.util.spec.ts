/* @license Enterprise */

import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { BillingSeatType } from 'src/engine/core-modules/billing/enums/billing-seat-type.enum';
import { moveFullSeatItemFirst } from 'src/engine/core-modules/billing/utils/move-full-seat-item-first.util';

type BillingSubscriptionItem = Parameters<
  typeof moveFullSeatItemFirst
>[0][number];

const buildItem = (
  id: string,
  metadata: { productKey: BillingProductKey; seatType?: BillingSeatType },
) =>
  ({ id, billingProduct: { metadata } }) as BillingSubscriptionItem & {
    id: string;
  };

describe('moveFullSeatItemFirst', () => {
  it('puts the full seats before the suspended ones and keeps the rest in order', () => {
    const items = moveFullSeatItemFirst([
      buildItem('suspended', {
        productKey: BillingProductKey.BASE_PRODUCT,
        seatType: BillingSeatType.SUSPENDED,
      }),
      buildItem('credit', { productKey: BillingProductKey.RESOURCE_CREDIT }),
      buildItem('full', { productKey: BillingProductKey.BASE_PRODUCT }),
    ]);

    expect(items.map(({ id }) => id)).toEqual(['full', 'suspended', 'credit']);
  });
});
