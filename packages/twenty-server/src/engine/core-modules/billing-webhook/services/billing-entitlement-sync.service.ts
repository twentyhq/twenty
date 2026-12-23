/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { BillingEntitlementEntity } from 'src/engine/core-modules/billing/entities/billing-entitlement.entity';
import { BillingEntitlementKey } from 'src/engine/core-modules/billing/enums/billing-entitlement-key.enum';
import { BILLING_ENTITLEMENT_STATE_LOCK_OPTIONS } from 'src/engine/core-modules/billing/constants/billing-entitlement-state-lock-options.constant';
import { type GrantableBillingEntitlementKey } from 'src/engine/core-modules/billing/types/grantable-billing-entitlement-key.type';
import { buildBillingEntitlementStateLockKey } from 'src/engine/core-modules/billing/utils/build-billing-entitlement-state-lock-key.util';
import { buildBillingEntitlementsFromLookupKeys } from 'src/engine/core-modules/billing/utils/build-billing-entitlements-from-lookup-keys.util';
import { UsageLimitQuotaService } from 'src/engine/core-modules/usage-limit/services/usage-limit-quota.service';
import { UsageLimitStockService } from 'src/engine/core-modules/usage-limit/services/usage-limit-stock.service';
import { ChannelVisibilityRoleWideAccessRevokeService } from 'src/engine/permissions/channel-visibility/services/channel-visibility-role-wide-access-revoke.service';
import { RowLevelPermissionPredicateGroupService } from 'src/engine/metadata-modules/row-level-permission-predicate/services/row-level-permission-predicate-group.service';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type EntitlementTransitionArgs = {
  workspaceId: string;
  stripeCustomerId: string;
  activeLookupKeys: string[];
};

type SyncedEntitlement = { key: BillingEntitlementKey; value: boolean };

// Transitions come from stored rows, not Stripe's previous_attributes, which reconciliation never has
@Injectable()
export class BillingEntitlementSyncService {
  constructor(
    @InjectWorkspaceScopedRepository(BillingEntitlementEntity)
    private readonly billingEntitlementRepository: WorkspaceScopedRepository<BillingEntitlementEntity>,
    private readonly rowLevelPermissionPredicateGroupService: RowLevelPermissionPredicateGroupService,
    private readonly channelVisibilityRoleWideAccessRevokeService: ChannelVisibilityRoleWideAccessRevokeService,
    private readonly usageLimitQuotaService: UsageLimitQuotaService,
    private readonly usageLimitStockService: UsageLimitStockService,
    private readonly cacheLockService: CacheLockService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async syncEntitlements({
    workspaceId,
    stripeCustomerId,
    activeLookupKeys,
  }: EntitlementTransitionArgs): Promise<SyncedEntitlement[]> {
    // Serialized so read-diff-commit forms one transition; this service is the rows' only writer
    return await this.cacheLockService.withLock(
      () =>
        this.applyEntitlementTransition({
          workspaceId,
          stripeCustomerId,
          activeLookupKeys,
        }),
      buildBillingEntitlementStateLockKey(workspaceId),
      BILLING_ENTITLEMENT_STATE_LOCK_OPTIONS,
    );
  }

  async grantEntitlement({
    workspaceId,
    stripeCustomerId,
    key,
  }: {
    workspaceId: string;
    stripeCustomerId: string;
    key: GrantableBillingEntitlementKey;
  }): Promise<void> {
    await this.cacheLockService.withLock(
      async () => {
        await this.billingEntitlementRepository.upsert(
          workspaceId,
          { workspaceId, stripeCustomerId, key, value: true },
          {
            conflictPaths: ['workspaceId', 'key'],
            skipUpdateIfNoValuesChanged: true,
          },
        );

        await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
          'billingEntitlements',
        ]);
      },
      buildBillingEntitlementStateLockKey(workspaceId),
      BILLING_ENTITLEMENT_STATE_LOCK_OPTIONS,
    );
  }

  private async applyEntitlementTransition({
    workspaceId,
    stripeCustomerId,
    activeLookupKeys,
  }: EntitlementTransitionArgs): Promise<SyncedEntitlement[]> {
    const storedEntitlements =
      await this.billingEntitlementRepository.find(workspaceId);

    const wasGranted = (key: BillingEntitlementKey) =>
      storedEntitlements.find((entitlement) => entitlement.key === key)
        ?.value === true;

    const billingEntitlements = buildBillingEntitlementsFromLookupKeys({
      workspaceId,
      stripeCustomerId,
      activeLookupKeys,
    });

    const isGranted = (key: BillingEntitlementKey) =>
      billingEntitlements.find((entitlement) => entitlement.key === key)
        ?.value === true;

    // Unenforced counters would be charged on enable; reset before committing so a failed reset is retried
    if (
      !wasGranted(BillingEntitlementKey.USAGE_LIMIT) &&
      isGranted(BillingEntitlementKey.USAGE_LIMIT)
    ) {
      await this.usageLimitQuotaService.dropIntraWorkspaceLimitCounters(
        workspaceId,
      );
      await this.usageLimitStockService.dropIntraWorkspaceLimitCounters(
        workspaceId,
      );
    }

    await this.billingEntitlementRepository.upsert(
      workspaceId,
      billingEntitlements,
      {
        conflictPaths: ['workspaceId', 'key'],
        skipUpdateIfNoValuesChanged: true,
      },
    );

    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      'billingEntitlements',
    ]);

    // After the commit so a failure fails closed (rows stay filtered); checked every pass so a failed cleanup retries
    if (!isGranted(BillingEntitlementKey.RLS)) {
      await this.rowLevelPermissionPredicateGroupService.deleteRowLevelPermissionPredicateGroupsOutsidePrincipalBaseAccessRoles(
        {
          workspaceId,
          keptPredicateGroupIds:
            await this.channelVisibilityRoleWideAccessRevokeService.findChannelRecordPredicateGroupIds(
              workspaceId,
            ),
        },
      );
    }

    return billingEntitlements.map(({ key, value }) => ({ key, value }));
  }
}
