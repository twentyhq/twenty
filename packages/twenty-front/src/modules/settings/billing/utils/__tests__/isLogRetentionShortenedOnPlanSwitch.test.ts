import { isLogRetentionShortenedOnPlanSwitch } from '@/settings/billing/utils/isLogRetentionShortenedOnPlanSwitch';
import { BillingPlanKey } from '~/generated-metadata/graphql';

describe('isLogRetentionShortenedOnPlanSwitch', () => {
  it.each([
    {
      scenario: 'shortened when the target plan keeps logs for less time',
      currentPlanKey: BillingPlanKey.ORGANIZATION_V2,
      targetPlanKey: BillingPlanKey.PRO_V2,
      expected: true,
    },
    {
      scenario: 'not shortened when the target plan keeps logs for longer',
      currentPlanKey: BillingPlanKey.PRO_V2,
      targetPlanKey: BillingPlanKey.ORGANIZATION_V2,
      expected: false,
    },
    {
      scenario: 'not shortened when both plans keep logs for 2 hours',
      currentPlanKey: BillingPlanKey.PRO,
      targetPlanKey: BillingPlanKey.ORGANIZATION_V3,
      expected: false,
    },
    {
      scenario: 'not shortened when both plans have a custom retention',
      currentPlanKey: BillingPlanKey.ORGANIZATION_V2,
      targetPlanKey: BillingPlanKey.ENTERPRISE_V2,
      expected: false,
    },
  ])(
    'should report log retention as $scenario',
    ({ currentPlanKey, targetPlanKey, expected }) => {
      expect(
        isLogRetentionShortenedOnPlanSwitch({ currentPlanKey, targetPlanKey }),
      ).toBe(expected);
    },
  );
});
