import { isFullSeatProductKey } from '@/settings/billing/utils/isFullSeatProductKey';
import { type BillingProductKey } from '~/generated-metadata/graphql';

type FullSeatSubscriptionItem = {
  billingProduct: { metadata: { productKey: BillingProductKey } };
};

export const findFullSeatSubscriptionItem = <
  TItem extends FullSeatSubscriptionItem,
>(
  billingSubscriptionItems: TItem[] | null | undefined,
): TItem | undefined =>
  billingSubscriptionItems?.find(({ billingProduct }) =>
    isFullSeatProductKey(billingProduct.metadata.productKey),
  );
