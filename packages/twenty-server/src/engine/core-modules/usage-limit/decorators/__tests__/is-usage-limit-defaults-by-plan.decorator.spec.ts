import { validateSync } from 'class-validator';

import { IsUsageLimitDefaultsByPlan } from 'src/engine/core-modules/usage-limit/decorators/is-usage-limit-defaults-by-plan.decorator';

describe('IsUsageLimitDefaultsByPlan', () => {
  class ConfigVariables {
    @IsUsageLimitDefaultsByPlan()
    usageLimitDefaultsByPlan: unknown;
  }

  const validate = (usageLimitDefaultsByPlan: unknown) =>
    validateSync(
      Object.assign(new ConfigVariables(), { usageLimitDefaultsByPlan }),
    );

  it.each<unknown>([
    {},
    { PRO_V2: {} },
    {
      PRO_V2: { API_RATE_LIMITING_LONG_LIMIT: 50, WORKSPACE_RECORD_LIMIT: 0 },
      TRIAL: { AI_USER_CREDITS_LIMIT: null },
    },
  ])('accepts %j', (usageLimitDefaultsByPlan) => {
    expect(validate(usageLimitDefaultsByPlan)).toHaveLength(0);
  });

  it.each<unknown>([
    'PRO_V2',
    [],
    { API_RATE_LIMITING_LONG_LIMIT: 50 },
    { PRO_V2: null },
    { PRO_V2: [50] },
    { PRO_V2: { API_RATE_LIMITING_LONG_LIMIT: '50' } },
    { PRO_V2: { API_RATE_LIMITING_LONG_LIMIT: -1 } },
    { PRO_V2: { API_RATE_LIMITING_LONG_LIMIT: true } },
    {
      PRO_V2: { API_RATE_LIMITING_LONG_LIMIT: 50 },
      TRIAL: { AI_USER_CREDITS_LIMIT: '' },
    },
  ])('refuses %j', (usageLimitDefaultsByPlan) => {
    expect(validate(usageLimitDefaultsByPlan)).toHaveLength(1);
  });
});
