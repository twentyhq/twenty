/* @license Enterprise */

import { UseFilters, UseGuards, UsePipes } from '@nestjs/common';
import { Parent, ResolveField } from '@nestjs/graphql';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { BILLING_ACCESS_POLICY } from 'src/engine/core-modules/billing/constants/billing-access-policy.constant';
import { BillingApplicationConnectedAccountOwnerDTO } from 'src/engine/core-modules/billing/dtos/billing-application-connected-account-owner.dto';
import { BillingSubscriptionEntity } from 'src/engine/core-modules/billing/entities/billing-subscription.entity';
import { BillingApplicationProductService } from 'src/engine/core-modules/billing/services/billing-application-product.service';
import { PreventNestToAutoLogGraphqlErrorsFilter } from 'src/engine/core-modules/graphql/filters/prevent-nest-to-auto-log-graphql-errors.filter';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { PermissionsGraphqlApiExceptionFilter } from 'src/engine/permissions/utils/permissions-graphql-api-exception.filter';

@MetadataResolver(() => BillingSubscriptionEntity)
@UsePipes(ResolverValidationPipe)
@UseFilters(
  PermissionsGraphqlApiExceptionFilter,
  PreventNestToAutoLogGraphqlErrorsFilter,
)
export class BillingSubscriptionConnectedAccountOwnersResolver {
  constructor(
    private readonly billingApplicationProductService: BillingApplicationProductService,
  ) {}

  // Reveals who connected private accounts, so it needs billing access unlike the rest of the subscription
  @ResolveField(() => [BillingApplicationConnectedAccountOwnerDTO], {
    nullable: true,
  })
  @UseGuards(AccessPolicyGuard(BILLING_ACCESS_POLICY))
  async applicationConnectedAccountOwners(
    @Parent() billingSubscription: BillingSubscriptionEntity,
  ): Promise<BillingApplicationConnectedAccountOwnerDTO[]> {
    return this.billingApplicationProductService.findConnectedAccountOwners({
      workspaceId: billingSubscription.workspaceId,
      billingSubscriptionItems:
        billingSubscription.billingSubscriptionItems ?? [],
    });
  }
}
