import { type ApplicationBillingPriceDTO } from 'src/engine/core-modules/application/dtos/application-billing-price.dto';
import { toApplicationPlanPriceInclusionDto } from 'src/engine/core-modules/application/utils/to-application-plan-price-inclusion-dto.util';
import { type PlanApplicationPrice } from 'src/engine/core-modules/billing/types/plan-application-billing.type';

describe('toApplicationPlanPriceInclusionDto', () => {
  it.each<{
    per: ApplicationBillingPriceDTO['per'];
    planApplicationPrice: PlanApplicationPrice;
    isFullyIncluded: boolean;
  }>([
    {
      per: 'CONNECTED_ACCOUNT',
      planApplicationPrice: { isFullyIncluded: true },
      isFullyIncluded: true,
    },
    {
      per: 'CONNECTED_ACCOUNT',
      planApplicationPrice: { includedPerWorkspaceMember: 1 },
      isFullyIncluded: false,
    },
    {
      per: 'WORKSPACE_MEMBER',
      planApplicationPrice: { includedPerWorkspaceMember: 1 },
      isFullyIncluded: true,
    },
    {
      per: 'WORKSPACE_MEMBER',
      planApplicationPrice: { includedPerWorkspace: 3 },
      isFullyIncluded: false,
    },
    {
      per: null,
      planApplicationPrice: { includedPerWorkspace: 1 },
      isFullyIncluded: true,
    },
  ])(
    'resolves $planApplicationPrice on a price per $per to isFullyIncluded=$isFullyIncluded',
    ({ per, planApplicationPrice, isFullyIncluded }) => {
      expect(
        toApplicationPlanPriceInclusionDto({
          billingPrice: { universalIdentifier: 'price-id', per },
          planApplicationPrice,
        }),
      ).toEqual({
        priceUniversalIdentifier: 'price-id',
        isFullyIncluded,
        includedPerWorkspaceMember:
          planApplicationPrice.includedPerWorkspaceMember ?? null,
        includedPerWorkspace: planApplicationPrice.includedPerWorkspace ?? null,
      });
    },
  );
});
