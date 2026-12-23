/* @license Enterprise */

import { type PlanApplicationBilling } from 'src/engine/core-modules/billing/types/plan-application-billing.type';
import { type PlanTargetApplicationProduct } from 'src/engine/core-modules/billing/types/plan-target-application-product.type';

export const computeBillableApplicationProducts = <
  TTargetApplicationProduct extends Pick<
    PlanTargetApplicationProduct,
    | 'applicationUniversalIdentifier'
    | 'applicationPriceUniversalIdentifier'
    | 'quantity'
  >,
>({
  targetApplicationProducts,
  workspaceMemberCount,
  planApplicationBillingByApplicationUniversalIdentifier,
}: {
  targetApplicationProducts: TTargetApplicationProduct[];
  workspaceMemberCount: number;
  planApplicationBillingByApplicationUniversalIdentifier: Map<
    string,
    PlanApplicationBilling
  >;
}): TTargetApplicationProduct[] =>
  targetApplicationProducts.flatMap((targetApplicationProduct) => {
    const {
      includedPerWorkspaceMember = 0,
      includedPerWorkspace = 0,
      isFullyIncluded = false,
    } = planApplicationBillingByApplicationUniversalIdentifier.get(
      targetApplicationProduct.applicationUniversalIdentifier,
    )?.prices[targetApplicationProduct.applicationPriceUniversalIdentifier] ??
    {};

    const quantity =
      targetApplicationProduct.quantity -
      includedPerWorkspaceMember * workspaceMemberCount -
      includedPerWorkspace;

    if (isFullyIncluded || quantity <= 0) {
      return [];
    }

    return [{ ...targetApplicationProduct, quantity }];
  });
