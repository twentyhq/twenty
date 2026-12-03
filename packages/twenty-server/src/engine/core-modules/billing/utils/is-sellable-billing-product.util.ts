/* @license Enterprise */

type SellableBillingProduct = {
  active: boolean;
  metadata: { isLegacy?: string | null };
};

export const isSellableBillingProduct = (
  billingProduct: SellableBillingProduct | undefined | null,
): boolean =>
  (billingProduct?.active ?? false) &&
  billingProduct?.metadata?.isLegacy !== 'true';
