import { BillingProductKey } from '~/generated-metadata/graphql';

export const isFullSeatProductKey = (
  productKey: string | null | undefined,
): boolean =>
  productKey === BillingProductKey.FULL_SEAT ||
  productKey === BillingProductKey.BASE_PRODUCT;
