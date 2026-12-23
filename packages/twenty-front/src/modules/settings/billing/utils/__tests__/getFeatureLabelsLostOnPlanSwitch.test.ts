import { getFeatureLabelsLostOnPlanSwitch } from '@/settings/billing/utils/getFeatureLabelsLostOnPlanSwitch';
import { BillingPlanKey } from '~/generated-metadata/graphql';

describe('getFeatureLabelsLostOnPlanSwitch', () => {
  it('should list the features the target plan excludes', () => {
    expect(
      getFeatureLabelsLostOnPlanSwitch({
        currentPlanKey: BillingPlanKey.ORGANIZATION_V2,
        displayedPlanKeys: [
          BillingPlanKey.ORGANIZATION_V2,
          BillingPlanKey.ORGANIZATION_V3,
        ],
        targetPlanKey: BillingPlanKey.ORGANIZATION_V3,
      }).map(({ message }) => message),
    ).toEqual(['SSO', 'Index management', 'Audit logs', 'Priority support']);
  });

  it('should list nothing when the target plan keeps every feature', () => {
    expect(
      getFeatureLabelsLostOnPlanSwitch({
        currentPlanKey: BillingPlanKey.ORGANIZATION_V2,
        displayedPlanKeys: [
          BillingPlanKey.ORGANIZATION_V2,
          BillingPlanKey.ENTERPRISE_V2,
        ],
        targetPlanKey: BillingPlanKey.ENTERPRISE_V2,
      }),
    ).toEqual([]);
  });

  it('should leave out a feature whose row the plans table hides', () => {
    expect(
      getFeatureLabelsLostOnPlanSwitch({
        currentPlanKey: BillingPlanKey.PRO,
        displayedPlanKeys: [
          BillingPlanKey.PRO,
          BillingPlanKey.PRO_V2,
          BillingPlanKey.ORGANIZATION_V2,
        ],
        targetPlanKey: BillingPlanKey.PRO_V2,
      }).map(({ message }) => message),
    ).toEqual(['Read/Edit/Delete permissions', 'Field-level permissions']);
  });

  it('should list that feature once the plans table shows its row', () => {
    expect(
      getFeatureLabelsLostOnPlanSwitch({
        currentPlanKey: BillingPlanKey.PRO,
        displayedPlanKeys: [
          BillingPlanKey.PRO,
          BillingPlanKey.PRO_V2,
          BillingPlanKey.ORGANIZATION_V3,
          BillingPlanKey.ENTERPRISE_V2,
        ],
        targetPlanKey: BillingPlanKey.PRO_V2,
      }).map(({ message }) => message),
    ).toEqual([
      'Index management',
      'Read/Edit/Delete permissions',
      'Field-level permissions',
    ]);
  });
});
