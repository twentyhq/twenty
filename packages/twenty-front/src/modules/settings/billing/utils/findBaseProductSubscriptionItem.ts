import {
  BillingProductKey,
  BillingSeatType,
} from '~/generated-metadata/graphql';

type BaseProductSubscriptionItem = {
  billingProduct: {
    metadata: {
      productKey: BillingProductKey;
      seatType?: BillingSeatType | null;
    };
  };
};

export const findBaseProductSubscriptionItem = <
  TItem extends BaseProductSubscriptionItem,
>(
  billingSubscriptionItems: TItem[] | null | undefined,
): TItem | undefined =>
  billingSubscriptionItems?.find(
    ({ billingProduct: { metadata } }) =>
      metadata.productKey === BillingProductKey.BASE_PRODUCT &&
      metadata.seatType !== BillingSeatType.SUSPENDED,
  );
