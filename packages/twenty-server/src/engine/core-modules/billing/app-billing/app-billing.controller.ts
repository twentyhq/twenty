/* @license Enterprise */

import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Post,
  Req,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';

import { Request } from 'express';
import {
  type CreditAvailability,
  type CreditUnavailableReason,
} from 'twenty-shared/application-runtime';
import { ApiPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { AppBillingService } from 'src/engine/core-modules/billing/app-billing/app-billing.service';
import { APP_BILLING_CHARGE_ACCESS_POLICY } from 'src/engine/core-modules/billing/app-billing/constants/app-billing-charge-access-policy.constant';
import { APP_BILLING_SUBSCRIPTION_ACCESS_POLICY } from 'src/engine/core-modules/billing/app-billing/constants/app-billing-subscription-access-policy.constant';
import { ChargeDto } from 'src/engine/core-modules/billing/app-billing/dtos/charge.dto';
import { BillingCreditAllowanceService } from 'src/engine/core-modules/billing/services/billing-credit-allowance.service';
import { type SubscriptionPlan } from 'src/engine/core-modules/billing/types/subscription-plan.type';
import { type SubscriptionInactiveReason } from 'src/engine/core-modules/billing/types/subscription-inactive-reason.type';
import { ThrottlerService } from 'src/engine/core-modules/throttler/throttler.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { UsageQuotaAdmissionService } from 'src/engine/core-modules/usage-limit/services/usage-quota-admission.service';
import { UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';
import { UsageResourceType } from 'src/engine/core-modules/usage/enums/usage-resource-type.enum';
import { JwtAuthGuard } from 'src/engine/guards/jwt-auth.guard';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';

// On top of the executor's throttle: application-access tokens are JWTs usable outside the runtime
const APP_BILLING_CHARGE_THROTTLE_LIMIT = 1000;
const APP_BILLING_CHARGE_THROTTLE_TTL_MS = 60_000;

const CREDIT_UNAVAILABLE_REASON_BY_SUBSCRIPTION_INACTIVE_REASON: Record<
  SubscriptionInactiveReason,
  CreditUnavailableReason
> = {
  WORKSPACE_SUSPENDED: 'workspace-suspended',
  NO_SUBSCRIPTION: 'no-subscription',
};

@Controller(`${ApiPath.App}/billing`)
@UseGuards(JwtAuthGuard)
export class AppBillingController {
  constructor(
    private readonly appBillingService: AppBillingService,
    private readonly billingCreditAllowanceService: BillingCreditAllowanceService,
    private readonly usageQuotaAdmissionService: UsageQuotaAdmissionService,
    private readonly throttlerService: ThrottlerService,
    private readonly twentyConfigService: TwentyConfigService,
  ) {}

  // Lets an app check credits before starting work; returns a verdict, never a balance an app has no business reading
  @Get('credits')
  @UseGuards(AccessPolicyGuard(APP_BILLING_CHARGE_ACCESS_POLICY))
  async credits(@Req() request: Request): Promise<CreditAvailability> {
    if (!isDefined(request.application) || !isDefined(request.workspace)) {
      throw new ForbiddenException(
        'App billing endpoint requires an APPLICATION_ACCESS token.',
      );
    }

    await this.throttlerService.tokenBucketThrottleOrThrow(
      `${request.workspace.id}-${request.application.id}-app-billing-credits`,
      1,
      APP_BILLING_CHARGE_THROTTLE_LIMIT,
      APP_BILLING_CHARGE_THROTTLE_TTL_MS,
    );

    const usageRefusal = await this.usageQuotaAdmissionService.findUsageRefusal(
      {
        workspaceId: request.workspace.id,
        resourceType: UsageResourceType.APP,
        operationType: UsageOperationType.ALL,
        spenders: { applicationId: request.application.id },
      },
    );

    if (!isDefined(usageRefusal)) {
      return { hasAvailableCredits: true };
    }

    if (usageRefusal.kind === 'subscriptionInactive') {
      return {
        hasAvailableCredits: false,
        reason:
          CREDIT_UNAVAILABLE_REASON_BY_SUBSCRIPTION_INACTIVE_REASON[
            usageRefusal.reason
          ],
      };
    }

    return { hasAvailableCredits: false, reason: 'no-credits' };
  }

  @Get('subscription')
  @UseGuards(AccessPolicyGuard(APP_BILLING_SUBSCRIPTION_ACCESS_POLICY))
  async subscription(
    @Req() request: Request,
  ): Promise<{ subscription: SubscriptionPlan | null }> {
    if (!isDefined(request.application) || !isDefined(request.workspace)) {
      throw new ForbiddenException(
        'App billing endpoint requires an APPLICATION_ACCESS token.',
      );
    }

    return {
      subscription:
        await this.billingCreditAllowanceService.getSubscriptionPlan(
          request.workspace.id,
        ),
    };
  }

  @Post('charge')
  @UseGuards(AccessPolicyGuard(APP_BILLING_CHARGE_ACCESS_POLICY))
  @HttpCode(HttpStatus.NO_CONTENT)
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  async charge(
    @Req() request: Request,
    @Body() charge: ChargeDto,
  ): Promise<void> {
    // Without billing no listener consumes the event, so fail fast rather than silently drop charges
    if (!this.twentyConfigService.get('IS_BILLING_ENABLED')) {
      throw new NotFoundException();
    }

    // Only application-access tokens populate `request.application`
    if (!isDefined(request.application) || !isDefined(request.workspace)) {
      throw new ForbiddenException(
        'App billing endpoint requires an APPLICATION_ACCESS token.',
      );
    }

    await this.throttlerService.tokenBucketThrottleOrThrow(
      `${request.workspace.id}-${request.application.id}-app-billing-charge`,
      1,
      APP_BILLING_CHARGE_THROTTLE_LIMIT,
      APP_BILLING_CHARGE_THROTTLE_TTL_MS,
    );

    await this.appBillingService.emitChargeEvent({
      workspaceId: request.workspace.id,
      applicationId: request.application.id,
      userWorkspaceId: request.userWorkspaceId,
      charge,
    });
  }
}
