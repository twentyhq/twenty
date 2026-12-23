/* @license Enterprise */

import chalk from 'chalk';
import { Command, Option } from 'nest-commander';
import { isDefined } from 'twenty-shared/utils';

import { WorkspaceActivationStatus } from 'twenty-shared/workspace';

import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import {
  type RunOnWorkspaceArgs,
  type WorkspaceCommandOptions,
  WorkspaceCommandRunner,
} from 'src/database/commands/command-runners/workspace.command-runner';
import { BillingEntitlementSyncService } from 'src/engine/core-modules/billing-webhook/services/billing-entitlement-sync.service';
import { LIVE_SUBSCRIPTION_STATUSES } from 'src/engine/core-modules/billing/constants/live-subscription-statuses.constant';
import { NO_BILLING_SUBSCRIPTION } from 'src/engine/core-modules/billing/constants/no-billing-subscription.constant';
import { BillingEntitlementEntity } from 'src/engine/core-modules/billing/entities/billing-entitlement.entity';
import { BillingEntitlementKey } from 'src/engine/core-modules/billing/enums/billing-entitlement-key.enum';
import { BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';
import { BillingUsageService } from 'src/engine/core-modules/billing/services/billing-usage.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

type BillingGrantEntitlementCommandOptions = WorkspaceCommandOptions & {
  entitlementKey: BillingEntitlementKey;
  planKey: Set<BillingPlanKey>;
};

type PlanGrantCount = {
  found: number;
  alreadyGranted: number;
  written: number;
};

// Stripe adds a newly attached feature at each subscription's next billing period: until then a sync denies it again
@Command({
  name: 'billing:grant-entitlement',
  description:
    'Grant an entitlement to the workspaces subscribed to the given plans',
})
export class BillingGrantEntitlementCommand extends WorkspaceCommandRunner<BillingGrantEntitlementCommandOptions> {
  private readonly grantCountByPlanKey = new Map<
    BillingPlanKey,
    PlanGrantCount
  >();

  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly billingUsageService: BillingUsageService,
    private readonly billingEntitlementSyncService: BillingEntitlementSyncService,
    @InjectWorkspaceScopedRepository(BillingEntitlementEntity)
    private readonly billingEntitlementRepository: WorkspaceScopedRepository<BillingEntitlementEntity>,
  ) {
    super(workspaceIteratorService, [
      WorkspaceActivationStatus.ACTIVE,
      WorkspaceActivationStatus.SUSPENDED,
    ]);
  }

  @Option({
    flags: '--entitlement-key <entitlement_key>',
    description: 'Entitlement key to grant, e.g. CUSTOM_INDEXES',
    required: true,
  })
  parseEntitlementKeyOrThrow(value: string): BillingEntitlementKey {
    // Turning USAGE_LIMIT on must reset the usage counters first, which only the Stripe sync does
    const acceptedEntitlementKeys = Object.values(BillingEntitlementKey).filter(
      (billingEntitlementKey) =>
        billingEntitlementKey !== BillingEntitlementKey.USAGE_LIMIT,
    );

    const entitlementKey = acceptedEntitlementKeys.find(
      (billingEntitlementKey) => billingEntitlementKey === value,
    );

    if (!isDefined(entitlementKey)) {
      throw new Error(
        `Entitlement key must be one of ${acceptedEntitlementKeys.join(', ')}, got ${value}`,
      );
    }

    return entitlementKey;
  }

  @Option({
    flags: '--plan-key <plan_key>',
    description:
      'Plan key whose subscribers get the entitlement. Can be specified multiple times.',
    required: true,
  })
  parsePlanKeyOrThrow(
    value: string,
    previous?: Set<BillingPlanKey>,
  ): Set<BillingPlanKey> {
    const planKey = Object.values(BillingPlanKey).find(
      (billingPlanKey) => billingPlanKey === value,
    );

    if (!isDefined(planKey)) {
      throw new Error(
        `Plan key must be one of ${Object.values(BillingPlanKey).join(', ')}, got ${value}`,
      );
    }

    return (previous ?? new Set<BillingPlanKey>()).add(planKey);
  }

  override async run(
    passedParams: string[],
    options: BillingGrantEntitlementCommandOptions,
  ): Promise<void> {
    if (!this.twentyConfigService.get('IS_BILLING_ENABLED')) {
      this.logger.log(
        chalk.yellow('Billing is disabled, skipping entitlement grant'),
      );

      return;
    }

    options.planKey.forEach((planKey) =>
      this.grantCountByPlanKey.set(planKey, {
        found: 0,
        alreadyGranted: 0,
        written: 0,
      }),
    );

    try {
      await super.run(passedParams, options);
    } finally {
      this.logGrantCounts(options);
    }
  }

  override async runOnWorkspace({
    workspaceId,
    options,
  }: RunOnWorkspaceArgs<BillingGrantEntitlementCommandOptions>): Promise<void> {
    const currentBillingSubscription =
      await this.billingUsageService.getCachedCurrentBillingSubscription(
        workspaceId,
      );

    if (currentBillingSubscription === NO_BILLING_SUBSCRIPTION) {
      return;
    }

    const { status, planKey, stripeCustomerId } = currentBillingSubscription;

    const grantCount =
      LIVE_SUBSCRIPTION_STATUSES.includes(status) && isDefined(planKey)
        ? this.grantCountByPlanKey.get(planKey)
        : undefined;

    if (!isDefined(grantCount)) {
      return;
    }

    const storedEntitlement = await this.billingEntitlementRepository.findOne(
      workspaceId,
      { where: { key: options.entitlementKey } },
    );

    const isAlreadyGranted = storedEntitlement?.value === true;

    grantCount.found += 1;
    grantCount.alreadyGranted += isAlreadyGranted ? 1 : 0;

    this.logger.verbose(
      `Workspace ${workspaceId} on ${planKey}: ${options.entitlementKey} ${isAlreadyGranted ? 'already true' : 'to write'}`,
    );

    if (options.dryRun) {
      return;
    }

    // Also runs when the row is already true: it writes nothing then, and repairs a cache left stale by a failed run
    await this.billingEntitlementSyncService.grantEntitlement({
      workspaceId,
      stripeCustomerId,
      key: options.entitlementKey,
    });

    grantCount.written += isAlreadyGranted ? 0 : 1;
  }

  private logGrantCounts({
    entitlementKey,
    dryRun,
  }: Pick<
    BillingGrantEntitlementCommandOptions,
    'entitlementKey' | 'dryRun'
  >): void {
    this.grantCountByPlanKey.forEach(
      ({ found, alreadyGranted, written }, planKey) => {
        const writeCount = dryRun
          ? `${found - alreadyGranted} to write`
          : `${written} written`;

        this.logger.log(
          chalk.blue(
            `${dryRun ? '[DRY RUN] ' : ''}${entitlementKey} for ${planKey} workspaces: ${found} found, ${alreadyGranted} already true, ${writeCount}`,
          ),
        );
      },
    );
  }
}
