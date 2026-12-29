import merge from 'lodash.merge';
import { Command } from 'nest-commander';
import {
  buildRecordsPermissions,
  type RolePermissionGrants,
} from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { APPLICATION_GRANT_ROLE_DEPENDENCY_FLAT_ENTITY_MAPS_KEYS } from 'src/engine/core-modules/application/application-grant-role/constants/application-grant-role-dependency-flat-entity-maps-keys.constant';
import { buildApplicationGrantRoleFromToFlatEntityMaps } from 'src/engine/core-modules/application/application-grant-role/utils/build-application-grant-role-from-to-flat-entity-maps.util';
import { fromFlatRoleToRolePermissionGrants } from 'src/engine/core-modules/application/application-grant-role/utils/from-flat-role-to-role-permission-grants.util';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type FromToAllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

const FULL_ACCESS: RolePermissionGrants = {
  recordsPermissions: buildRecordsPermissions(() => true),
  canUpdateAllSettings: true,
  canAccessAllTools: true,
  canAccessAllInboxChannels: true,
  canAccessAllApplications: true,
};

// Safe without a fence: an OAuth client without a role has the rights of its member, which full access also gives
@RegisteredWorkspaceCommand('2.77.0', 1798545400000)
@Command({
  name: 'upgrade:2-77:backfill-oauth-client-grant-roles',
  description: 'Give every installed OAuth client without a role its own one',
})
export class BackfillOAuthClientGrantRolesCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly applicationService: ApplicationService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    const { flatApplicationMaps, flatRoleTargetMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
        'flatRoleTargetMaps',
      ]);
    const applicationIdsWithRole = new Set(
      Object.values(flatRoleTargetMaps.byUniversalIdentifier).map(
        (flatRoleTarget) => flatRoleTarget?.targetApplicationId,
      ),
    );
    const oAuthClientsWithoutRole = Object.values(flatApplicationMaps.byId)
      .filter(isDefined)
      .filter(
        ({ id, deletedAt, sourceType }) =>
          sourceType === ApplicationRegistrationSourceType.OAUTH_ONLY &&
          !isDefined(deletedAt) &&
          !applicationIdsWithRole.has(id),
      );

    if (!isNonEmptyArray(oAuthClientsWithoutRole)) {
      return;
    }

    this.logger.log(
      `${options.dryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: giving a role to ${oAuthClientsWithoutRole.length} OAuth client(s)`,
    );

    if (options.dryRun) {
      return;
    }

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const { featureFlagsMap, billingEntitlements, ...flatEntityMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        ...APPLICATION_GRANT_ROLE_DEPENDENCY_FLAT_ENTITY_MAPS_KEYS,
        'flatAgentChatChannelRoleMaps',
        'featureFlagsMap',
        'billingEntitlements',
      ]);
    const { flatRoleMaps, flatAgentChatChannelRoleMaps } = flatEntityMaps;
    const now = new Date().toISOString();
    const createdRolesByUniversalIdentifier: typeof flatRoleMaps.byUniversalIdentifier =
      {};
    const fromToAllFlatEntityMaps: FromToAllUniversalFlatEntityMaps = {};

    // One migration for all of them: clients that register themselves can be many, and each migration recomputes the caches
    for (const flatApplication of oAuthClientsWithoutRole) {
      const requestedFlatRole = isDefined(flatApplication.requestedRoleId)
        ? findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: flatApplication.requestedRoleId,
            flatEntityMaps: flatRoleMaps,
          })
        : undefined;
      const grantRoleFromTo = buildApplicationGrantRoleFromToFlatEntityMaps({
        targetFlatApplication: flatApplication,
        requestedFlatRole,
        existingGrantRole: undefined,
        workspaceCustomApplicationUniversalIdentifier:
          workspaceCustomFlatApplication.universalIdentifier,
        flatEntityMaps: {
          ...flatEntityMaps,
          flatRoleMaps: {
            ...flatRoleMaps,
            byUniversalIdentifier: {
              ...flatRoleMaps.byUniversalIdentifier,
              ...createdRolesByUniversalIdentifier,
            },
          },
        },
        flatAgentChatChannelRoleMaps,
        grantPermissions: isDefined(requestedFlatRole)
          ? fromFlatRoleToRolePermissionGrants({
              flatRole: requestedFlatRole,
              ...flatEntityMaps,
            })
          : FULL_ACCESS,
        now,
      });

      merge(
        createdRolesByUniversalIdentifier,
        grantRoleFromTo.flatRoleMaps?.to.byUniversalIdentifier,
      );
      merge(fromToAllFlatEntityMaps, grantRoleFromTo);
    }

    const result =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigrationFromTo(
        {
          workspaceId,
          buildOptions: {
            isSystemBuild: true,
            inferDeletionFromMissingEntities: true,
            applicationUniversalIdentifier:
              workspaceCustomFlatApplication.universalIdentifier,
          },
          fromToAllFlatEntityMaps,
          dependencyAllFlatEntityMaps: structuredClone(flatEntityMaps),
          additionalCacheDataMaps: { featureFlagsMap, billingEntitlements },
        },
      );

    if (result.status === 'fail') {
      throw new Error(
        `Workspace ${workspaceId}: could not give a role to its OAuth clients: ${JSON.stringify(result.report)}`,
      );
    }
  }
}
