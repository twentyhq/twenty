/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type PlanTargetApplicationProduct } from 'src/engine/core-modules/billing/types/plan-target-application-product.type';
import { type TargetApplicationProduct } from 'src/engine/core-modules/billing/types/target-application-product.type';

export const applyApplicationPricePlanTerms = ({
  targetApplicationProducts,
  planKey,
}: {
  targetApplicationProducts: TargetApplicationProduct[];
  planKey: string | undefined;
}): PlanTargetApplicationProduct[] =>
  targetApplicationProducts.flatMap(
    ({ unitCount, price, ...targetApplicationProduct }) => {
      const { amountCents, freeQuantity = 0 } =
        (isDefined(planKey) ? price.planOverrides?.[planKey] : undefined) ??
        price;

      const quantity = unitCount - freeQuantity;

      // An amount of 0 includes the price in the plan
      if (amountCents === 0 || quantity <= 0) {
        return [];
      }

      return [
        {
          ...targetApplicationProduct,
          price: { ...price, amountCents },
          quantity,
        },
      ];
    },
  );
