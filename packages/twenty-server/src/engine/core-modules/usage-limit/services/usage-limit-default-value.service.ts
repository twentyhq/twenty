import { Injectable } from '@nestjs/common';

import { isUndefined } from '@sniptt/guards';

import { BillingCreditAllowanceService } from 'src/engine/core-modules/billing/services/billing-credit-allowance.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { type UsageLimitDefaultDefinition } from 'src/engine/core-modules/usage-limit/types/usage-limit-default-definition.type';
import { getPlanLimitDefaultValue } from 'src/engine/core-modules/usage-limit/utils/get-plan-limit-default-value.util';
import { isCrossWorkspaceSpeedLimitDefault } from 'src/engine/core-modules/usage-limit/utils/is-cross-workspace-speed-limit-default.util';

@Injectable()
export class UsageLimitDefaultValueService {
  constructor(
    private readonly billingCreditAllowanceService: BillingCreditAllowanceService,
    private readonly twentyConfigService: TwentyConfigService,
  ) {}

  async findDefaultLimitValue({
    workspaceId,
    usageLimitDefault,
  }: {
    workspaceId: string;
    usageLimitDefault: UsageLimitDefaultDefinition;
  }): Promise<number | null> {
    const { limitValueConfigVariable } = usageLimitDefault;

    const instanceValue =
      this.twentyConfigService.get(limitValueConfigVariable) ?? null;

    if (isCrossWorkspaceSpeedLimitDefault(usageLimitDefault)) {
      return instanceValue;
    }

    const usageLimitDefaultsByPlan = this.twentyConfigService.get(
      'USAGE_LIMIT_DEFAULTS_BY_PLAN',
    );

    const isSetByAPlan = Object.values(usageLimitDefaultsByPlan).some(
      (planUsageLimitDefaults) =>
        !isUndefined(planUsageLimitDefaults[limitValueConfigVariable]),
    );

    if (!isSetByAPlan) {
      return instanceValue;
    }

    return getPlanLimitDefaultValue({
      usageLimitDefaultsByPlan,
      subscriptionPlan:
        await this.billingCreditAllowanceService.getSubscriptionPlan(
          workspaceId,
        ),
      limitValueConfigVariable,
      instanceValue,
    });
  }
}
