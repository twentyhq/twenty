import { type ApplicationBillingPriceDTO } from 'src/engine/core-modules/application/dtos/application-billing-price.dto';
import { toApplicationPlanPriceInclusionDto } from 'src/engine/core-modules/application/utils/to-application-plan-price-inclusion-dto.util';
import { type PlanApplicationPrice } from 'src/engine/core-modules/billing/types/plan-application-billing.type';
import { computeBillableApplicationProducts } from 'src/engine/core-modules/billing/utils/compute-billable-application-products.util';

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

  it.each<{
    per: ApplicationBillingPriceDTO['per'];
    planApplicationPrice: PlanApplicationPrice;
  }>(
    ([null, 'WORKSPACE_MEMBER'] as const).flatMap((per) =>
      [
        {},
        { isFullyIncluded: true },
        { includedPerWorkspaceMember: 1 },
        { includedPerWorkspace: 1 },
        { includedPerWorkspace: 3 },
      ].map((planApplicationPrice) => ({ per, planApplicationPrice })),
    ),
  )(
    'agrees with billing on $planApplicationPrice for a price per $per',
    ({ per, planApplicationPrice }) => {
      const isNeverBilled = [1, 4, 50].every(
        (workspaceMemberCount) =>
          computeBillableApplicationProducts({
            targetApplicationProducts: [
              {
                applicationUniversalIdentifier: 'application-id',
                applicationPriceUniversalIdentifier: 'price-id',
                quantity: per === null ? 1 : workspaceMemberCount,
              },
            ],
            workspaceMemberCount,
            planApplicationBillingByApplicationUniversalIdentifier: new Map([
              [
                'application-id',
                { prices: { 'price-id': planApplicationPrice } },
              ],
            ]),
          }).length === 0,
      );

      expect(
        toApplicationPlanPriceInclusionDto({
          billingPrice: { universalIdentifier: 'price-id', per },
          planApplicationPrice,
        }).isFullyIncluded,
      ).toBe(isNeverBilled);
    },
  );
});
