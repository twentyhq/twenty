import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { type BillingSubscriptionEntity } from 'src/engine/core-modules/billing/entities/billing-subscription.entity';
import { BillingSubscriptionService } from 'src/engine/core-modules/billing/services/billing-subscription.service';
import { StripeCustomerService } from 'src/engine/core-modules/billing/stripe/services/stripe-customer.service';
import { isSendInvoiceSubscription } from 'src/engine/core-modules/billing/utils/is-send-invoice-subscription.util';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import {
  WorkflowVersionEntity,
  WorkflowVersionStatus,
} from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { WorkspaceTypeConversionBlocker } from 'src/engine/core-modules/workspace-type-conversion/enums/workspace-type-conversion-blocker.enum';
import { findUserWorkspaceIdsWithoutManagerRole } from 'src/engine/core-modules/workspace-type-conversion/utils/find-user-workspace-ids-without-manager-role.util';
import { WorkspaceType } from 'src/engine/core-modules/workspace/types/workspace-type.type';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

@Injectable()
export class WorkspaceTypeConversionEligibilityService {
  constructor(
    @InjectRepository(UserWorkspaceEntity)
    private readonly userWorkspaceRepository: Repository<UserWorkspaceEntity>,
    @InjectWorkspaceScopedRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: WorkspaceScopedRepository<ConnectedAccountEntity>,
    @InjectWorkspaceScopedRepository(WorkflowVersionEntity)
    private readonly workflowVersionRepository: WorkspaceScopedRepository<WorkflowVersionEntity>,
    private readonly billingSubscriptionService: BillingSubscriptionService,
    private readonly stripeCustomerService: StripeCustomerService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
  ) {}

  async findBlockers({
    workspaceId,
    targetWorkspaceType,
  }: {
    workspaceId: string;
    targetWorkspaceType: WorkspaceType;
  }): Promise<WorkspaceTypeConversionBlocker[]> {
    const billingSubscription =
      await this.billingSubscriptionService.getCurrentBillingSubscription({
        workspaceId,
      });

    if (!isDefined(billingSubscription)) {
      return [WorkspaceTypeConversionBlocker.SUBSCRIPTION_MISSING];
    }

    return targetWorkspaceType === WorkspaceType.APP_DEVELOPER
      ? this.findConversionToAppDeveloperBlockers({
          workspaceId,
          billingSubscription,
        })
      : this.findConversionToCrmBlockers({ billingSubscription });
  }

  private async findConversionToAppDeveloperBlockers({
    workspaceId,
    billingSubscription,
  }: {
    workspaceId: string;
    billingSubscription: BillingSubscriptionEntity;
  }): Promise<WorkspaceTypeConversionBlocker[]> {
    const [userWorkspaces, hasConnectedAccount, hasActiveWorkflow, flatMaps] =
      await Promise.all([
        this.userWorkspaceRepository.find({
          select: ['id'],
          where: { workspaceId },
        }),
        this.connectedAccountRepository.exists(workspaceId),
        this.workflowVersionRepository.existsBy(workspaceId, {
          status: WorkflowVersionStatus.ACTIVE,
        }),
        this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps({
          workspaceId,
          flatMapsKeys: ['flatRoleTargetMaps', 'flatRoleMaps'],
        }),
      ]);

    const hasPendingSubscriptionChange =
      isDefined(billingSubscription.phases[1]) ||
      billingSubscription.cancelAtPeriodEnd;

    const hasMemberWithoutManagerRole =
      findUserWorkspaceIdsWithoutManagerRole({
        userWorkspaceIds: userWorkspaces.map(({ id }) => id),
        ...flatMaps,
      }).length > 0;

    return [
      ...(hasPendingSubscriptionChange
        ? [WorkspaceTypeConversionBlocker.PENDING_SUBSCRIPTION_CHANGE]
        : []),
      ...(hasMemberWithoutManagerRole
        ? [WorkspaceTypeConversionBlocker.MEMBER_WITHOUT_ADMIN_ROLE]
        : []),
      ...(hasConnectedAccount
        ? [WorkspaceTypeConversionBlocker.CONNECTED_ACCOUNT]
        : []),
      ...(hasActiveWorkflow
        ? [WorkspaceTypeConversionBlocker.ACTIVE_WORKFLOW]
        : []),
    ];
  }

  private async findConversionToCrmBlockers({
    billingSubscription,
  }: {
    billingSubscription: BillingSubscriptionEntity;
  }): Promise<WorkspaceTypeConversionBlocker[]> {
    const hasPaymentMethod =
      isSendInvoiceSubscription(billingSubscription) ||
      (await this.stripeCustomerService.hasPaymentMethod(
        billingSubscription.stripeCustomerId,
      ));

    return hasPaymentMethod
      ? []
      : [WorkspaceTypeConversionBlocker.PAYMENT_METHOD_MISSING];
  }
}
