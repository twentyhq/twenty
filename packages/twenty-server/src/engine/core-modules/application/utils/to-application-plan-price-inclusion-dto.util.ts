import { type ApplicationBillingPriceDTO } from 'src/engine/core-modules/application/dtos/application-billing-price.dto';
import { type ApplicationPlanPriceInclusionDTO } from 'src/engine/core-modules/application/dtos/application-plan-price-inclusion.dto';
import { type PlanApplicationPrice } from 'src/engine/core-modules/billing/types/plan-application-billing.type';

export const toApplicationPlanPriceInclusionDto = ({
  billingPrice: { universalIdentifier, per },
  planApplicationPrice: {
    includedPerWorkspaceMember = 0,
    includedPerWorkspace = 0,
    isFullyIncluded = false,
  },
}: {
  billingPrice: Pick<ApplicationBillingPriceDTO, 'universalIdentifier' | 'per'>;
  planApplicationPrice: PlanApplicationPrice;
}): ApplicationPlanPriceInclusionDTO => {
  // Must agree with computeBillableApplicationProducts for any member count
  const coversEveryUnit =
    (per === null && includedPerWorkspaceMember + includedPerWorkspace > 0) ||
    (per === 'WORKSPACE_MEMBER' && includedPerWorkspaceMember > 0);

  return {
    priceUniversalIdentifier: universalIdentifier,
    isFullyIncluded: isFullyIncluded || coversEveryUnit,
    includedPerWorkspaceMember: includedPerWorkspaceMember || null,
    includedPerWorkspace: includedPerWorkspace || null,
  };
};
