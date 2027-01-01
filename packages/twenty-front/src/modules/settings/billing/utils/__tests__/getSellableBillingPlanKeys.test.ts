import { getSellableBillingPlanKeys } from '@/settings/billing/utils/getSellableBillingPlanKeys';
import { BillingPlanKey } from '~/generated-metadata/graphql';

describe('getSellableBillingPlanKeys', () => {
  it('returns the plans on sale in list order', () => {
    expect(
      getSellableBillingPlanKeys([
        { isSellable: false, planKey: BillingPlanKey.PRO },
        { isSellable: true, planKey: BillingPlanKey.ENTERPRISE },
        { isSellable: true, planKey: BillingPlanKey.PRO_V2 },
        { isSellable: true, planKey: BillingPlanKey.ORGANIZATION_V2 },
      ]),
    ).toEqual([
      BillingPlanKey.ENTERPRISE,
      BillingPlanKey.PRO_V2,
      BillingPlanKey.ORGANIZATION_V2,
    ]);
  });
});
