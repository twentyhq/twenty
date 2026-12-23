/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type BillingProductEntity } from 'src/engine/core-modules/billing/entities/billing-product.entity';
import { type BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';
import { type PlanApplicationPriceInclusion } from 'src/engine/core-modules/billing/types/plan-application-price-inclusion.type';
import { isSellableBillingProduct } from 'src/engine/core-modules/billing/utils/is-sellable-billing-product.util';
import { parsePlanApplicationBillingMetadataEntries } from 'src/engine/core-modules/billing/utils/parse-plan-application-billing-metadata-entries.util';

export const collectPlanApplicationPriceInclusions = (
  plans: {
    planKey: BillingPlanKey;
    baseProducts: Pick<BillingProductEntity, 'active' | 'metadata'>[];
  }[],
): PlanApplicationPriceInclusion[] =>
  plans.flatMap(({ planKey, baseProducts }) => {
    const baseProduct =
      baseProducts.find(isSellableBillingProduct) ?? baseProducts[0];

    if (!isDefined(baseProduct)) {
      return [];
    }

    return parsePlanApplicationBillingMetadataEntries(
      baseProduct.metadata,
    ).flatMap(({ applicationUniversalIdentifier, planApplicationBilling }) =>
      Object.entries(planApplicationBilling?.prices ?? {}).map(
        ([priceUniversalIdentifier, planApplicationPrice]) => ({
          planKey,
          applicationUniversalIdentifier,
          priceUniversalIdentifier,
          includedPerWorkspaceMember:
            planApplicationPrice.includedPerWorkspaceMember ?? 0,
          includedPerWorkspace: planApplicationPrice.includedPerWorkspace ?? 0,
          isFullyIncluded: planApplicationPrice.isFullyIncluded ?? false,
        }),
      ),
    );
  });
