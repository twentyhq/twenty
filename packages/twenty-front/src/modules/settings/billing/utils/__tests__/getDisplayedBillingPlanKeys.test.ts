import { getDisplayedBillingPlanKeys } from '@/settings/billing/utils/getDisplayedBillingPlanKeys';
import { BillingPlanKey } from '~/generated-metadata/graphql';

describe('getDisplayedBillingPlanKeys', () => {
  it('should put a current plan that is off sale before the compared plans', () => {
    expect(
      getDisplayedBillingPlanKeys({
        comparedPlanKeys: [
          BillingPlanKey.PRO_V2,
          BillingPlanKey.ORGANIZATION_V2,
        ],
        currentPlanKey: BillingPlanKey.PRO,
      }),
    ).toEqual([
      BillingPlanKey.PRO,
      BillingPlanKey.PRO_V2,
      BillingPlanKey.ORGANIZATION_V2,
    ]);
  });

  it('should not repeat a current plan that is already compared', () => {
    expect(
      getDisplayedBillingPlanKeys({
        comparedPlanKeys: [
          BillingPlanKey.PRO_V2,
          BillingPlanKey.ORGANIZATION_V2,
        ],
        currentPlanKey: BillingPlanKey.ORGANIZATION_V2,
      }),
    ).toEqual([BillingPlanKey.PRO_V2, BillingPlanKey.ORGANIZATION_V2]);
  });
});
