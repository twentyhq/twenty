import { InjectDataSource } from '@nestjs/typeorm';

import { Command } from 'nest-commander';
import { isDefined } from 'twenty-shared/utils';
import { DataSource } from 'typeorm';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { findMarketplaceFlatApplications } from 'src/database/commands/upgrade-version-command/2-66/utils/find-marketplace-flat-applications.util';
import {
  planStandaloneRoleHandover,
  type StandaloneRoleHandover,
} from 'src/database/commands/upgrade-version-command/2-67/utils/plan-standalone-role-handover.util';
import { computeMarketplaceApplicationRoleAssignability } from 'src/database/commands/upgrade-version-command/2-67/utils/compute-marketplace-application-role-assignability.util';
import { computeMarketplaceApplicationRoleCloneLabel } from 'src/database/commands/upgrade-version-command/2-66/utils/build-marketplace-application-role-clone.util';
import {
  findOutsideHolderFlatRoleTargets,
  selectMarketplaceApplicationRoles,
} from 'src/database/commands/upgrade-version-command/2-66/utils/select-marketplace-application-roles.util';
import { AppTokenType } from 'src/engine/core-modules/app-token/app-token.entity';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { WorkspaceMetadataVersionService } from 'src/engine/metadata-modules/workspace-metadata-version/services/workspace-metadata-version.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const ROLE_RELATED_FLAT_ENTITY_MAPS_KEYS = (
  [
    'role',
    'roleTarget',
    'objectPermission',
    'fieldPermission',
    'rolePermissionFlag',
    'rowLevelPermissionRule',
    'rowLevelPermissionPredicate',
    'rowLevelPermissionPredicateGroup',
    'agentChatChannelRole',
  ] as const
).map(getMetadataFlatEntityMapsKey);

@RegisteredWorkspaceCommand('2.67.0', 1796137516104)
@Command({
  name: 'upgrade:2-67:hand-over-marketplace-application-standalone-roles',
  description:
    'Give the workspace custom app the roles a marketplace app declares that are neither its requested role nor used by its agents, when someone holds them, keeping their id, holders, rules and field permissions under a free label, and make the unused ones unassignable to members and API keys',
})
export class HandOverMarketplaceApplicationStandaloneRolesCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly applicationService: ApplicationService,
    private readonly workspaceMetadataVersionService: WorkspaceMetadataVersionService,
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

    const {
      flatRoleMaps,
      flatRoleTargetMaps,
      flatAgentMaps,
      ...flatEntityMaps
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatRoleMaps',
      'flatRoleTargetMaps',
      'flatAgentMaps',
      'flatObjectPermissionMaps',
      'flatFieldPermissionMaps',
      'flatRolePermissionFlagMaps',
      'flatRowLevelPermissionRuleMaps',
      'flatRowLevelPermissionPredicateGroupMaps',
      'flatRowLevelPermissionPredicateMaps',
      'flatAgentChatChannelRoleMaps',
    ]);

    const workspaceDefaultRoleId =
      await this.findWorkspaceDefaultRoleId(workspaceId);
    const invitationRoleIds = await this.findInvitationRoleIds(workspaceId);
    const takenLabels = new Set(
      Object.values(flatRoleMaps.byUniversalIdentifier)
        .filter(isDefined)
        .map(({ label }) => label),
    );
    const handovers: StandaloneRoleHandover[] = [];
    const restrictedFlatRoles: FlatRole[] = [];

    for (const flatApplication of marketplaceFlatApplications) {
      const { standaloneFlatRoles, ownAgentUniversalIdentifiers } =
        selectMarketplaceApplicationRoles({
          flatApplication,
          flatRoleMaps,
          flatRoleTargetMaps,
          flatAgentMaps,
        });

      const applicationHandovers = standaloneFlatRoles.flatMap(
        (flatRole): StandaloneRoleHandover[] => {
          const holderFlatRoleTargets = findOutsideHolderFlatRoleTargets({
            flatRole,
            flatRoleTargetMaps,
            ownAgentUniversalIdentifiers,
          });
          const isWorkspaceDefaultRole = flatRole.id === workspaceDefaultRoleId;
          const isCarriedByInvitation = invitationRoleIds.has(flatRole.id);

          // A role nobody holds stays with the app, unassignable to members and API keys as any later version must declare it
          if (
            holderFlatRoleTargets.length === 0 &&
            !isWorkspaceDefaultRole &&
            !isCarriedByInvitation
          ) {
            if (
              flatRole.canBeAssignedToUsers ||
              flatRole.canBeAssignedToApiKeys
            ) {
              restrictedFlatRoles.push(flatRole);
            }

            return [];
          }

          const label = computeMarketplaceApplicationRoleCloneLabel({
            originalLabel: flatRole.label,
            takenLabels,
          });

          takenLabels.add(label);

          return [
            planStandaloneRoleHandover({
              flatRole,
              label,
              assignability: computeMarketplaceApplicationRoleAssignability({
                flatRole,
                holderFlatRoleTargets,
                isWorkspaceDefaultRole,
                isCarriedByInvitation,
              }),
              workspaceCustomApplicationUniversalIdentifier:
                workspaceCustomFlatApplication.universalIdentifier,
              flatEntityMaps: { ...flatEntityMaps, flatRoleTargetMaps },
            }),
          ];
        },
      );

      if (applicationHandovers.length === 0) {
        continue;
      }

      this.logger.log(
        `${isDryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}, application ${flatApplication.universalIdentifier}: ${applicationHandovers.length} standalone role(s) handed over to the workspace custom application (${applicationHandovers.map(({ flatRole, label }) => `"${flatRole.label}" as "${label}"`).join(', ')}), ${applicationHandovers.reduce((count, { rows }) => count + rows.length, 0)} row(s) rewritten`,
      );

      handovers.push(...applicationHandovers);
    }

    if (restrictedFlatRoles.length > 0) {
      this.logger.log(
        `${isDryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: ${restrictedFlatRoles.length} unused standalone role(s) made unassignable to members and API keys (${restrictedFlatRoles.map(({ label }) => `"${label}"`).join(', ')})`,
      );
    }

    if (
      isDryRun ||
      (handovers.length === 0 && restrictedFlatRoles.length === 0)
    ) {
      return;
    }

    await this.coreDataSource.transaction(async (entityManager) => {
      if (restrictedFlatRoles.length > 0) {
        await entityManager.query(
          `UPDATE core."role" SET "canBeAssignedToUsers" = false, "canBeAssignedToApiKeys" = false
           WHERE id = ANY($1) AND "workspaceId" = $2`,
          [restrictedFlatRoles.map(({ id }) => id), workspaceId],
        );
      }

      for (const { flatRole, label, assignability, rows } of handovers) {
        await entityManager.query(
          `UPDATE core."role" SET label = $1, "canBeAssignedToUsers" = $2, "canBeAssignedToApiKeys" = $3, "canBeAssignedToAgents" = $4
           WHERE id = $5 AND "workspaceId" = $6`,
          [
            label,
            assignability.canBeAssignedToUsers,
            assignability.canBeAssignedToApiKeys,
            assignability.canBeAssignedToAgents,
            flatRole.id,
            workspaceId,
          ],
        );

        for (const { tableName, id, universalIdentifier } of rows) {
          await entityManager.query(
            `UPDATE core."${tableName}" SET "applicationId" = $1, "universalIdentifier" = $2 WHERE id = $3 AND "workspaceId" = $4`,
            [
              workspaceCustomFlatApplication.id,
              universalIdentifier,
              id,
              workspaceId,
            ],
          );
        }
      }
    });

    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      ...ROLE_RELATED_FLAT_ENTITY_MAPS_KEYS,
      'rolesPermissions',
    ]);
    await this.workspaceMetadataVersionService.incrementMetadataVersion(
      workspaceId,
    );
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

  private async findInvitationRoleIds(
    workspaceId: string,
  ): Promise<Set<string>> {
    const invitations: { roleId: string }[] = await this.coreDataSource.query(
      `SELECT DISTINCT context->>'roleId' AS "roleId" FROM core."appToken"
       WHERE "workspaceId" = $1 AND type = ANY($2) AND "deletedAt" IS NULL AND "revokedAt" IS NULL
       AND "expiresAt" > now() AND context->>'roleId' IS NOT NULL`,
      [
        workspaceId,
        [AppTokenType.InvitationToken, AppTokenType.OnboardingInvitationToken],
      ],
    );

    return new Set(invitations.map(({ roleId }) => roleId));
  }
}
