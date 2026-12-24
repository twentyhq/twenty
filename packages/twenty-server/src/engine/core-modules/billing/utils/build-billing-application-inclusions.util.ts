/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type BillingApplicationInclusionDTO } from 'src/engine/core-modules/billing/dtos/billing-application-inclusion.dto';
import { type BillingProductEntity } from 'src/engine/core-modules/billing/entities/billing-product.entity';
import { type BillingSubscriptionItemEntity } from 'src/engine/core-modules/billing/entities/billing-subscription-item.entity';
import { type PlanApplicationBilling } from 'src/engine/core-modules/billing/types/plan-application-billing.type';
import { type DeclaredApplicationPrice } from 'src/engine/core-modules/billing/utils/collect-declared-application-prices.util';
import { computeApplicationPriceQuantity } from 'src/engine/core-modules/billing/utils/compute-application-price-quantity.util';
import {
  computeConnectedAccountCountsPerMember,
  type ConnectedAccountCount,
} from 'src/engine/core-modules/billing/utils/compute-connected-account-counts-per-member.util';
import { computeBillableApplicationProducts } from 'src/engine/core-modules/billing/utils/compute-billable-application-products.util';

export const buildBillingApplicationInclusions = ({
  declaredPrices,
  workspaceMemberCount,
  connectedAccountCounts,
  planApplicationBillingByApplicationUniversalIdentifier,
  billingSubscriptionItems,
}: {
  declaredPrices: DeclaredApplicationPrice[];
  workspaceMemberCount: number;
  connectedAccountCounts: ConnectedAccountCount[];
  planApplicationBillingByApplicationUniversalIdentifier: Map<
    string,
    PlanApplicationBilling
  >;
  billingSubscriptionItems: (Pick<
    BillingSubscriptionItemEntity,
    'id' | 'quantity'
  > & {
    billingProduct: Pick<BillingProductEntity, 'metadata'>;
  })[];
}): BillingApplicationInclusionDTO[] =>
  declaredPrices.flatMap(
    ({
      applicationId,
      applicationUniversalIdentifier,
      applicationName,
      price,
    }) => {
      const connectedAccountCountsPerMember =
        price.per === 'CONNECTED_ACCOUNT'
          ? computeConnectedAccountCountsPerMember({
              applicationId,
              connectedAccountCounts,
            })
          : undefined;
      const unitCounts = {
        workspaceMemberCount,
        connectedAccountCount: (connectedAccountCountsPerMember ?? []).reduce(
          (total, connectedAccountCount) => total + connectedAccountCount,
          0,
        ),
      };
      const usedQuantity = computeApplicationPriceQuantity({
        price: { per: price.per },
        ...unitCounts,
      });
      const paidQuantity = computeApplicationPriceQuantity({
        price,
        ...unitCounts,
      });
      const computeBillableQuantity = ({
        quantity,
        accountCountsPerMember,
      }: {
        quantity: number;
        accountCountsPerMember?: number[];
      }) =>
        computeBillableApplicationProducts({
          targetApplicationProducts: [
            {
              applicationUniversalIdentifier,
              applicationPriceUniversalIdentifier: price.universalIdentifier,
              quantity,
              connectedAccountCountsPerMember: accountCountsPerMember,
            },
          ],
          workspaceMemberCount,
          planApplicationBillingByApplicationUniversalIdentifier,
        })[0]?.quantity ?? 0;

      const billableQuantity = computeBillableQuantity({
        quantity: paidQuantity,
        accountCountsPerMember: connectedAccountCountsPerMember,
      });

      const billingSubscriptionItem = billingSubscriptionItems.find(
        ({ billingProduct: { metadata } }) =>
          metadata.applicationUniversalIdentifier ===
            applicationUniversalIdentifier &&
          metadata.applicationPriceUniversalIdentifier ===
            price.universalIdentifier,
      );

      if (!isDefined(billingSubscriptionItem) && billableQuantity > 0) {
        return [];
      }

      // The subscription item can lag the usage and the plan, and units still billed must not show as free or included.
      const unbilledQuantity = Math.max(
        0,
        usedQuantity - Number(billingSubscriptionItem?.quantity ?? 0),
      );
      const freeQuantity = Math.min(
        usedQuantity - paidQuantity,
        unbilledQuantity,
      );
      const includedInPlanQuantity = Math.min(
        paidQuantity - billableQuantity,
        unbilledQuantity - freeQuantity,
      );

      const isIncludedButUnused =
        usedQuantity === 0 &&
        !isDefined(billingSubscriptionItem) &&
        computeBillableQuantity({
          quantity: 1,
          accountCountsPerMember: [1],
        }) === 0;

      if (freeQuantity + includedInPlanQuantity === 0 && !isIncludedButUnused) {
        return [];
      }

      return [
        {
          billingSubscriptionItemId: billingSubscriptionItem?.id ?? null,
          applicationId,
          applicationName,
          priceUniversalIdentifier: price.universalIdentifier,
          pricePer: price.per ?? null,
          freeQuantity,
          includedInPlanQuantity,
        },
      ];
    },
  );
