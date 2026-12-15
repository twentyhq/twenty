import { InjectDataSource } from '@nestjs/typeorm';

import { Command } from 'nest-commander';
import { isDefined } from 'twenty-shared/utils';
import { DataSource } from 'typeorm';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { findMarketplaceFlatApplications } from 'src/database/commands/upgrade-version-command/2-66/utils/find-marketplace-flat-applications.util';
import {
  getHandedOverRoleUniversalIdentifier,
  planStandaloneRoleHandover,
  type StandaloneRoleHandover,
} from 'src/database/commands/upgrade-version-command/2-67/utils/plan-standalone-role-handover.util';
import { computeMarketplaceApplicationRoleCloneLabel } from 'src/database/commands/upgrade-version-command/2-66/utils/build-marketplace-application-role-clone.util';
import { selectMarketplaceApplicationRoles } from 'src/database/commands/upgrade-version-command/2-66/utils/select-marketplace-application-roles.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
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
    'agentChatChannel',
    'fieldMetadata',
    'objectMetadata',
    'permissionFlag',
  ] as const
).map(getMetadataFlatEntityMapsKey);

@RegisteredWorkspaceCommand('2.67.0', 1796208411510)
@Command({
  name: 'upgrade:2-67:hand-over-marketplace-application-standalone-roles',
  description:
    'Give the workspace custom app the roles a marketplace app declares that are neither its requested role nor used by its agents, keeping their id, holders, rules and field permissions under a free label and new universal identifiers',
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

    const takenLabels = new Set(
      Object.values(flatRoleMaps.byUniversalIdentifier)
        .filter(isDefined)
        .map(({ label }) => label),
    );
    const handovers: StandaloneRoleHandover[] = [];

    for (const flatApplication of marketplaceFlatApplications) {
      // A role the app declared again after an earlier hand-over stays with it, as its copy already exists
      const standaloneFlatRoles = selectMarketplaceApplicationRoles({
        flatApplication,
        flatRoleMaps,
        flatRoleTargetMaps,
        flatAgentMaps,
      }).standaloneFlatRoles.filter(
        (flatRole) =>
          !isDefined(
            flatRoleMaps.byUniversalIdentifier[
              getHandedOverRoleUniversalIdentifier({
                originalRoleUniversalIdentifier: flatRole.universalIdentifier,
                workspaceCustomApplicationUniversalIdentifier:
                  workspaceCustomFlatApplication.universalIdentifier,
              })
            ],
          ),
      );

      if (standaloneFlatRoles.length === 0) {
        continue;
      }

      const applicationHandovers = standaloneFlatRoles.map((flatRole) => {
        const label = computeMarketplaceApplicationRoleCloneLabel({
          originalLabel: flatRole.label,
          takenLabels,
        });

        takenLabels.add(label);

        return planStandaloneRoleHandover({
          flatRole,
          label,
          workspaceCustomApplicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
          flatEntityMaps: { ...flatEntityMaps, flatRoleTargetMaps },
        });
      });

      this.logger.log(
        `${isDryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}, application ${flatApplication.universalIdentifier}: ${applicationHandovers.length} standalone role(s) handed over to the workspace custom application (${applicationHandovers.map(({ flatRole, label }) => `"${flatRole.label}" as "${label}"`).join(', ')}), ${applicationHandovers.reduce((count, { rows }) => count + rows.length, 0)} row(s) rewritten`,
      );

      handovers.push(...applicationHandovers);
    }

    if (isDryRun || handovers.length === 0) {
      return;
    }

    await this.coreDataSource.transaction(async (entityManager) => {
      for (const { flatRole, label, rows } of handovers) {
        await entityManager.query(
          `UPDATE core."role" SET label = $1 WHERE id = $2 AND "workspaceId" = $3 AND "applicationId" = $4`,
          [label, flatRole.id, workspaceId, flatRole.applicationId],
        );

        for (const { tableName, id, universalIdentifier } of rows) {
          await entityManager.query(
            `UPDATE core."${tableName}" SET "applicationId" = $1, "universalIdentifier" = $2 WHERE id = $3 AND "workspaceId" = $4 AND "applicationId" = $5`,
            [
              workspaceCustomFlatApplication.id,
              universalIdentifier,
              id,
              workspaceId,
              flatRole.applicationId,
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
}
