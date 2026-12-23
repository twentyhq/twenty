import { getFeatureLabelsLostOnPlanSwitch } from '@/settings/billing/utils/getFeatureLabelsLostOnPlanSwitch';
import { BillingPlanKey } from '~/generated-metadata/graphql';

describe('getFeatureLabelsLostOnPlanSwitch', () => {
  it('should list the features the target plan excludes', () => {
    expect(
      getFeatureLabelsLostOnPlanSwitch({
        currentPlanKey: BillingPlanKey.ORGANIZATION_V2,
        targetPlanKey: BillingPlanKey.ORGANIZATION_V3,
      }).map(({ message }) => message),
    ).toEqual(['SSO', 'Index management', 'Audit logs', 'Priority support']);
  });

  it('should list nothing when the target plan keeps every feature', () => {
    expect(
      getFeatureLabelsLostOnPlanSwitch({
        currentPlanKey: BillingPlanKey.ORGANIZATION_V2,
        targetPlanKey: BillingPlanKey.ENTERPRISE_V2,
      }),
    ).toEqual([]);
  });
});
