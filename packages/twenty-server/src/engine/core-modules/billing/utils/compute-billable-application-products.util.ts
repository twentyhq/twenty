/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type PlanApplicationBilling } from 'src/engine/core-modules/billing/types/plan-application-billing.type';
import { type TargetApplicationProduct } from 'src/engine/core-modules/billing/types/target-application-product.type';

export const computeBillableApplicationProducts = <
  TTargetApplicationProduct extends Pick<
    TargetApplicationProduct,
    | 'applicationUniversalIdentifier'
    | 'applicationPriceUniversalIdentifier'
    | 'quantity'
    | 'connectedAccountCountsPerMember'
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

    const { connectedAccountCountsPerMember } = targetApplicationProduct;

    // An account a member does not use is not available to the other members.
    const quantityIncludedForMembers = isDefined(
      connectedAccountCountsPerMember,
    )
      ? connectedAccountCountsPerMember.reduce(
          (total, connectedAccountCount) =>
            total + Math.min(connectedAccountCount, includedPerWorkspaceMember),
          0,
        )
      : includedPerWorkspaceMember * workspaceMemberCount;

    const quantity =
      targetApplicationProduct.quantity -
      quantityIncludedForMembers -
      includedPerWorkspace;

    if (isFullyIncluded || quantity <= 0) {
      return [];
    }

    return [{ ...targetApplicationProduct, quantity }];
  });
