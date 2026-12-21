/* @license Enterprise */

import { type TargetApplicationProduct } from 'src/engine/core-modules/billing/types/target-application-product.type';

export const computeBillableApplicationProducts = <
  TTargetApplicationProduct extends Pick<
    TargetApplicationProduct,
    'applicationPriceUniversalIdentifier' | 'quantity'
  >,
>({
  targetApplicationProducts,
  seats,
  includedApplicationPricesPerSeat,
}: {
  targetApplicationProducts: TTargetApplicationProduct[];
  seats: number;
  includedApplicationPricesPerSeat: Map<string, number>;
}): TTargetApplicationProduct[] =>
  targetApplicationProducts.flatMap((targetApplicationProduct) => {
    const includedQuantityPerSeat =
      includedApplicationPricesPerSeat.get(
        targetApplicationProduct.applicationPriceUniversalIdentifier,
      ) ?? 0;

    const quantity =
      targetApplicationProduct.quantity - includedQuantityPerSeat * seats;

    return quantity > 0 ? [{ ...targetApplicationProduct, quantity }] : [];
  });
