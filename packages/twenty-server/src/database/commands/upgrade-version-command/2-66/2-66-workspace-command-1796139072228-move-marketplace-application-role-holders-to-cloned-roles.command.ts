import { InjectDataSource } from '@nestjs/typeorm';

import { Command } from 'nest-commander';
import { DataSource } from 'typeorm';
import { v4 } from 'uuid';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { findMarketplaceFlatApplications } from 'src/database/commands/upgrade-version-command/2-66/utils/find-marketplace-flat-applications.util';
import {
  buildMarketplaceApplicationRoleMoveOperations,
  type MarketplaceApplicationRoleMove,
  type MarketplaceApplicationRoleMoveSummary,
  type PendingInvitation,
  planMarketplaceApplicationRoleMoves,
} from 'src/database/commands/upgrade-version-command/2-66/utils/plan-marketplace-application-role-moves.util';
import { AppTokenType } from 'src/engine/core-modules/app-token/app-token.entity';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

const formatSummary = (summary: MarketplaceApplicationRoleMoveSummary) =>
  [
    `${summary.rolesCloned} role(s) cloned with ${summary.channelAccessesCopied} inbox channel access(es)`,
    `holders moved: ${summary.membersMoved} member(s), ${summary.apiKeysMoved} API key(s), ${summary.webhooksMoved} webhook(s), ${summary.agentsMoved} agent(s)`,
    `${summary.defaultRolesMoved} default role(s) moved`,
    `${summary.invitationsRepointed} invitation(s) repointed`,
  ].join('; ');

@RegisteredWorkspaceCommand('2.66.0', 1796139072228)
@Command({
  name: 'upgrade:2-66:move-marketplace-application-role-holders-to-cloned-roles',
  description:
    'Move every holder of a marketplace app requested or agent role, other than its own agents, to a workspace-owned copy of the role, along with the workspace default role and pending invitations',
})
export class MoveMarketplaceApplicationRoleHoldersToClonedRolesCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly applicationService: ApplicationService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly coreEntityCacheService: CoreEntityCacheService,
    @InjectDataSource()
    private readonly coreDataSource: DataSource,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    const isDryRun = options.dryRun ?? false;

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);

    const marketplaceFlatApplications = findMarketplaceFlatApplications({
      flatApplicationMaps,
      workspaceCustomApplicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
    });

    if (marketplaceFlatApplications.length === 0) {
      return;
    }

    const workspaceDefaultRoleId =
      await this.findWorkspaceDefaultRoleId(workspaceId);
    const pendingInvitations = await this.findPendingInvitations(workspaceId);
    const failedApplicationUniversalIdentifiers: string[] = [];

    for (const flatApplication of marketplaceFlatApplications) {
      const isSuccess = await this.moveApplicationRoleHolders({
        workspaceId,
        flatApplication,
        workspaceCustomApplicationUniversalIdentifier:
          workspaceCustomFlatApplication.universalIdentifier,
        workspaceDefaultRoleId,
        pendingInvitations,
        isDryRun,
      });

      if (!isSuccess) {
        failedApplicationUniversalIdentifiers.push(
          flatApplication.universalIdentifier,
        );
      }
    }

    if (failedApplicationUniversalIdentifiers.length > 0) {
      throw new Error(
        `Workspace ${workspaceId}: could not move the role holders of applications ${failedApplicationUniversalIdentifiers.join(', ')}`,
      );
    }
  }

  private async moveApplicationRoleHolders({
    workspaceId,
    flatApplication,
    workspaceCustomApplicationUniversalIdentifier,
    workspaceDefaultRoleId,
    pendingInvitations,
    isDryRun,
  }: {
    workspaceId: string;
    flatApplication: FlatApplication;
    workspaceCustomApplicationUniversalIdentifier: string;
    workspaceDefaultRoleId: string | null;
    pendingInvitations: PendingInvitation[];
    isDryRun: boolean;
  }): Promise<boolean> {
    // Reloaded for each application so clone labels stay unique across the batch
    const {
      flatRoleMaps,
      flatRoleTargetMaps,
      flatAgentMaps,
      flatObjectPermissionMaps,
      flatFieldPermissionMaps,
      flatRolePermissionFlagMaps,
      flatRowLevelPermissionRuleMaps,
      flatRowLevelPermissionPredicateMaps,
      flatRowLevelPermissionPredicateGroupMaps,
      flatAgentChatChannelRoleMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatRoleMaps',
      'flatRoleTargetMaps',
      'flatAgentMaps',
      'flatObjectPermissionMaps',
      'flatFieldPermissionMaps',
      'flatRolePermissionFlagMaps',
      'flatRowLevelPermissionRuleMaps',
      'flatRowLevelPermissionPredicateMaps',
      'flatRowLevelPermissionPredicateGroupMaps',
      'flatAgentChatChannelRoleMaps',
    ]);

    const now = new Date().toISOString();

    const moves = planMarketplaceApplicationRoleMoves({
      flatApplication,
      workspaceCustomApplicationUniversalIdentifier,
      workspaceDefaultRoleId,
      pendingInvitations,
      flatEntityMaps: {
        flatRoleMaps,
        flatObjectPermissionMaps,
        flatFieldPermissionMaps,
        flatRolePermissionFlagMaps,
        flatRowLevelPermissionRuleMaps,
        flatRowLevelPermissionPredicateMaps,
        flatRowLevelPermissionPredicateGroupMaps,
        flatAgentChatChannelRoleMaps,
      },
      flatRoleTargetMaps,
      flatAgentMaps,
      generateId: v4,
      now,
    });

    if (moves.length === 0) {
      return true;
    }

    const { operations, summary } =
      buildMarketplaceApplicationRoleMoveOperations({ moves, now });

    this.logger.log(
      `${isDryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}, application ${flatApplication.universalIdentifier}: ${formatSummary(summary)}`,
    );

    if (Object.keys(operations).length > 0) {
      const result =
        await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
          {
            workspaceId,
            isSystemBuild: true,
            dryRun: isDryRun,
            applicationUniversalIdentifier:
              workspaceCustomApplicationUniversalIdentifier,
            allFlatEntityOperationByMetadataName: operations,
          },
        );

      if (result.status === 'fail') {
        this.logger.error(
          `Workspace ${workspaceId}: could not move the role holders of application ${flatApplication.universalIdentifier}: ${JSON.stringify(result.report)}`,
        );

        return false;
      }
    }

    if (!isDryRun) {
      await this.repointWorkspaceReferences({ workspaceId, moves });
    }

    return true;
  }

  private async findWorkspaceDefaultRoleId(
    workspaceId: string,
  ): Promise<string | null> {
    const [workspace] = await this.coreDataSource.query(
      `SELECT "defaultRoleId" FROM core."workspace" WHERE id = $1`,
      [workspaceId],
    );

    return workspace?.defaultRoleId ?? null;
  }

  private async findPendingInvitations(
    workspaceId: string,
  ): Promise<PendingInvitation[]> {
    return await this.coreDataSource.query(
      `SELECT id, context->>'roleId' AS "roleId" FROM core."appToken"
       WHERE "workspaceId" = $1 AND type = ANY($2) AND "deletedAt" IS NULL AND "revokedAt" IS NULL
       AND "expiresAt" > now() AND context->>'roleId' IS NOT NULL`,
      [
        workspaceId,
        [
          AppTokenType.InvitationToken,
          AppTokenType.OnboardingInvitationToken,
        ],
      ],
    );
  }

  private async repointWorkspaceReferences({
    workspaceId,
    moves,
  }: {
    workspaceId: string;
    moves: MarketplaceApplicationRoleMove[];
  }): Promise<void> {
    for (const {
      originalFlatRole,
      cloneRoleId,
      isWorkspaceDefaultRole,
      invitationIds,
    } of moves) {
      if (isWorkspaceDefaultRole) {
        await this.coreDataSource.query(
          `UPDATE core."workspace" SET "defaultRoleId" = $1 WHERE id = $2 AND "defaultRoleId" = $3`,
          [cloneRoleId, workspaceId, originalFlatRole.id],
        );
        await this.coreEntityCacheService.invalidate(
          'workspaceEntity',
          workspaceId,
        );
      }

      if (invitationIds.length > 0) {
        await this.coreDataSource.query(
          `UPDATE core."appToken" SET context = jsonb_set(context, '{roleId}', to_jsonb($1::text))
           WHERE "workspaceId" = $2 AND id = ANY($3::uuid[])`,
          [cloneRoleId, workspaceId, invitationIds],
        );
      }
    }
  }
}
