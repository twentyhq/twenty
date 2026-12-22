import { type OptionalNumericConfigVariableKey } from 'src/engine/core-modules/twenty-config/types/optional-numeric-config-variable-key.type';
import { type PlanUsageLimitDefaults } from 'src/engine/core-modules/usage-limit/types/plan-usage-limit-defaults.type';
import { getPlanLimitDefaultValue } from 'src/engine/core-modules/usage-limit/utils/get-plan-limit-default-value.util';

const INSTANCE_VALUE = 7;

const usageLimitDefaultsByPlan: Record<string, PlanUsageLimitDefaults> = {
  PRO: {
    WORKSPACE_RECORD_LIMIT: 1_000,
    EMAIL_SEND_WORKSPACE_DAILY_LIMIT: null,
    AI_USER_CREDITS_LIMIT: 5_000,
  },
  TRIAL: {
    AI_USER_CREDITS_LIMIT: null,
    WORKSPACE_STORAGE_LIMIT_BYTES: 100,
  },
};

describe('getPlanLimitDefaultValue', () => {
  it.each<
    [string | null, boolean, OptionalNumericConfigVariableKey, number | null]
  >([
    ['PRO', false, 'WORKSPACE_RECORD_LIMIT', 1_000],
    ['PRO', false, 'EMAIL_SEND_WORKSPACE_DAILY_LIMIT', null],
    ['PRO', false, 'WORKSPACE_STORAGE_LIMIT_BYTES', INSTANCE_VALUE],
    ['PRO', false, 'AI_USER_CREDITS_LIMIT', 5_000],
    ['UNKNOWN', false, 'WORKSPACE_RECORD_LIMIT', INSTANCE_VALUE],
    [null, false, 'WORKSPACE_RECORD_LIMIT', INSTANCE_VALUE],
    ['PRO', true, 'AI_USER_CREDITS_LIMIT', null],
    ['PRO', true, 'WORKSPACE_STORAGE_LIMIT_BYTES', 100],
    ['PRO', true, 'WORKSPACE_RECORD_LIMIT', 1_000],
    ['UNKNOWN', true, 'EMAIL_SEND_WORKSPACE_DAILY_LIMIT', INSTANCE_VALUE],
    [null, true, 'AI_USER_CREDITS_LIMIT', null],
  ])(
    'on %s with isTrialing %s, %s is %p',
    (planKey, isTrialing, limitValueConfigVariable, expected) => {
      expect(
        getPlanLimitDefaultValue({
          usageLimitDefaultsByPlan,
          subscriptionPlan: { planKey, isTrialing },
          limitValueConfigVariable,
          instanceValue: INSTANCE_VALUE,
        }),
      ).toBe(expected);
    },
  );

  it('keeps the instance value without a subscription', () => {
    expect(
      getPlanLimitDefaultValue({
        usageLimitDefaultsByPlan,
        subscriptionPlan: null,
        limitValueConfigVariable: 'WORKSPACE_RECORD_LIMIT',
        instanceValue: INSTANCE_VALUE,
      }),
    ).toBe(INSTANCE_VALUE);
  });
});

describe('getPlanLimitDefaultValue for the per-minute API limit', () => {
  const INSTANCE_API_LIMIT = 100;

  const usageLimitDefaultsByPlanWithoutApiLimit: Record<
    string,
    PlanUsageLimitDefaults
  > = {
    PRO_V2: { AI_USER_CREDITS_LIMIT: 830_000 },
    ORGANIZATION_V2: { AI_USER_CREDITS_LIMIT: 4_160_000 },
    TRIAL: { AI_USER_CREDITS_LIMIT: null },
  };

  const usageLimitDefaultsByPlanWithApiLimit: Record<
    string,
    PlanUsageLimitDefaults
  > = {
    ...usageLimitDefaultsByPlanWithoutApiLimit,
    PRO_V2: {
      AI_USER_CREDITS_LIMIT: 830_000,
      API_RATE_LIMITING_LONG_LIMIT: 50,
    },
  };

  const getApiLimit = ({
    usageLimitDefaultsByPlan,
    subscriptionPlan,
  }: {
    usageLimitDefaultsByPlan: Record<string, PlanUsageLimitDefaults>;
    subscriptionPlan: { planKey: string | null; isTrialing: boolean } | null;
  }) =>
    getPlanLimitDefaultValue({
      usageLimitDefaultsByPlan,
      subscriptionPlan,
      limitValueConfigVariable: 'API_RATE_LIMITING_LONG_LIMIT',
      instanceValue: INSTANCE_API_LIMIT,
    });

  it('gives a plan the value it sets', () => {
    expect(
      getApiLimit({
        usageLimitDefaultsByPlan: usageLimitDefaultsByPlanWithApiLimit,
        subscriptionPlan: { planKey: 'PRO_V2', isTrialing: false },
      }),
    ).toBe(50);
  });

  it.each(['PRO', 'ORGANIZATION_V2', 'ORGANIZATION_V3', 'ENTERPRISE_V2'])(
    'keeps the instance value on %s, which sets none',
    (planKey) => {
      expect(
        getApiLimit({
          usageLimitDefaultsByPlan: usageLimitDefaultsByPlanWithApiLimit,
          subscriptionPlan: { planKey, isTrialing: false },
        }),
      ).toBe(INSTANCE_API_LIMIT);
    },
  );

  it('keeps the instance value without a subscription', () => {
    expect(
      getApiLimit({
        usageLimitDefaultsByPlan: usageLimitDefaultsByPlanWithApiLimit,
        subscriptionPlan: null,
      }),
    ).toBe(INSTANCE_API_LIMIT);
  });

  it('follows the plan during a trial when TRIAL sets none', () => {
    expect(
      getApiLimit({
        usageLimitDefaultsByPlan: usageLimitDefaultsByPlanWithApiLimit,
        subscriptionPlan: { planKey: 'PRO_V2', isTrialing: true },
      }),
    ).toBe(50);
  });

  it.each<{ planKey: string | null; isTrialing: boolean } | null>([
    { planKey: 'PRO_V2', isTrialing: false },
    { planKey: 'PRO_V2', isTrialing: true },
    { planKey: 'ORGANIZATION_V2', isTrialing: false },
    null,
  ])(
    'keeps the instance value for %j when no plan sets one',
    (subscriptionPlan) => {
      expect(
        getApiLimit({
          usageLimitDefaultsByPlan: usageLimitDefaultsByPlanWithoutApiLimit,
          subscriptionPlan,
        }),
      ).toBe(INSTANCE_API_LIMIT);
    },
  );
});
