import { Command } from 'nest-commander';
import { getObjectPermissionUniversalIdentifier } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { findMarketplaceFlatApplications } from 'src/database/commands/upgrade-version-command/2-66/utils/find-marketplace-flat-applications.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { CHANNEL_RECORD_RULE_UNIVERSAL_IDENTIFIER_SEEDS } from 'src/engine/permissions/channel-visibility/constants/channel-record-rule-universal-identifier-seeds.constant';
import { getChannelRecordRuleUniversalIdentifier } from 'src/engine/permissions/channel-visibility/utils/get-channel-record-rule-universal-identifier.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

@RegisteredWorkspaceCommand('2.67.0', 1796204518874)
@Command({
  name: 'upgrade:2-67:remove-row-level-permissions-from-application-requested-roles',
  description:
    'Delete the row level permissions of marketplace application requested roles, which the engine never applies, with the attachment and call recording object permissions the 2.64 upgrade created with its rules',
})
export class RemoveRowLevelPermissionsFromApplicationRequestedRolesCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly applicationService: ApplicationService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );
    const {
      flatApplicationMaps,
      flatRoleMaps,
      flatRoleTargetMaps,
      flatObjectPermissionMaps,
      flatFieldPermissionMaps,
      flatRowLevelPermissionRuleMaps,
      flatRowLevelPermissionPredicateGroupMaps,
      flatRowLevelPermissionPredicateMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatApplicationMaps',
      'flatRoleMaps',
      'flatRoleTargetMaps',
      'flatObjectPermissionMaps',
      'flatFieldPermissionMaps',
      'flatRowLevelPermissionRuleMaps',
      'flatRowLevelPermissionPredicateGroupMaps',
      'flatRowLevelPermissionPredicateMaps',
    ]);

    const requestedRoleIds = findMarketplaceFlatApplications({
      flatApplicationMaps,
      workspaceCustomApplicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
    })
      .map(({ requestedRoleId }) => requestedRoleId)
      .filter(isDefined);

    const requestedRoleIdSet = new Set(requestedRoleIds);
    const ofRequestedRoles = <TFlatEntity extends { roleId: string }>(
      byUniversalIdentifier: Partial<Record<string, TFlatEntity>>,
    ): TFlatEntity[] =>
      Object.values(byUniversalIdentifier)
        .filter(isDefined)
        .filter(({ roleId }) => requestedRoleIdSet.has(roleId));

    const requestedRoleTargets = ofRequestedRoles(
      flatRoleTargetMaps.byUniversalIdentifier,
    );
    const requestedRoleRules = ofRequestedRoles(
      flatRowLevelPermissionRuleMaps.byUniversalIdentifier,
    );
    const requestedRolePredicateGroups = ofRequestedRoles(
      flatRowLevelPermissionPredicateGroupMaps.byUniversalIdentifier,
    );
    const requestedRolePredicates = ofRequestedRoles(
      flatRowLevelPermissionPredicateMaps.byUniversalIdentifier,
    );
    const requestedRoleFieldPermissions = ofRequestedRoles(
      flatFieldPermissionMaps.byUniversalIdentifier,
    );
    const requestedRoleObjectPermissions = ofRequestedRoles(
      flatObjectPermissionMaps.byUniversalIdentifier,
    );

    for (const requestedRoleId of requestedRoleIds) {
      const requestedFlatRole = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: requestedRoleId,
        flatEntityMaps: flatRoleMaps,
      });

      if (!isDefined(requestedFlatRole)) {
        continue;
      }

      const {
        universalIdentifier: roleUniversalIdentifier,
        applicationUniversalIdentifier,
      } = requestedFlatRole;
      const ofRequestedRole = <TFlatEntity extends { roleId: string }>(
        flatEntities: TFlatEntity[],
      ): TFlatEntity[] =>
        flatEntities.filter(({ roleId }) => roleId === requestedRoleId);

      const isHeldByWorkspace = ofRequestedRole(requestedRoleTargets).some(
        ({ userWorkspaceId, apiKeyId, webhookId }) =>
          isDefined(userWorkspaceId) ||
          isDefined(apiKeyId) ||
          isDefined(webhookId),
      );

      if (isHeldByWorkspace) {
        continue;
      }

      const rules = ofRequestedRole(requestedRoleRules);
      const predicateGroups = ofRequestedRole(requestedRolePredicateGroups);
      const predicates = ofRequestedRole(requestedRolePredicates);
      const fieldPermissions = ofRequestedRole(
        requestedRoleFieldPermissions,
      ).filter(
        ({
          rowLevelPermissionRuleId,
          rowLevelPermissionPredicateGroupId,
        }) =>
          isDefined(rowLevelPermissionRuleId) ||
          isDefined(rowLevelPermissionPredicateGroupId),
      );

      const channelRecordRuleUniversalIdentifiers =
        CHANNEL_RECORD_RULE_UNIVERSAL_IDENTIFIER_SEEDS.map(
          (ruleUniversalIdentifierSeed) =>
            getChannelRecordRuleUniversalIdentifier({
              ruleUniversalIdentifierSeed,
              roleUniversalIdentifier,
              kind: 'rule',
            }),
        );
      const channelRecordRuleObjectPermissionUniversalIdentifiers = rules
        .filter(({ universalIdentifier }) =>
          channelRecordRuleUniversalIdentifiers.includes(universalIdentifier),
        )
        .map(({ objectMetadataUniversalIdentifier }) =>
          getObjectPermissionUniversalIdentifier({
            applicationUniversalIdentifier,
            roleUniversalIdentifier,
            objectUniversalIdentifier: objectMetadataUniversalIdentifier,
          }),
        );
      const objectPermissions = ofRequestedRole(
        requestedRoleObjectPermissions,
      ).filter(({ universalIdentifier }) =>
        channelRecordRuleObjectPermissionUniversalIdentifiers.includes(
          universalIdentifier,
        ),
      );

      if (
        rules.length === 0 &&
        predicateGroups.length === 0 &&
        predicates.length === 0 &&
        fieldPermissions.length === 0
      ) {
        continue;
      }

      this.logger.log(
        `${options.dryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: deleting ${rules.length} row level permission rule(s), ${fieldPermissions.length} field permission(s) and ${objectPermissions.length} object permission(s) from the requested role of application ${applicationUniversalIdentifier}`,
      );

      if (options.dryRun) {
        continue;
      }

      const result =
        await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
          {
            workspaceId,
            isSystemBuild: true,
            applicationUniversalIdentifier,
            allFlatEntityOperationByMetadataName: {
              objectPermission: {
                flatEntityToCreate: [],
                flatEntityToUpdate: [],
                flatEntityToDelete: objectPermissions,
              },
              fieldPermission: {
                flatEntityToCreate: [],
                flatEntityToUpdate: [],
                flatEntityToDelete: fieldPermissions,
              },
              rowLevelPermissionRule: {
                flatEntityToCreate: [],
                flatEntityToUpdate: [],
                flatEntityToDelete: rules,
              },
              rowLevelPermissionPredicateGroup: {
                flatEntityToCreate: [],
                flatEntityToUpdate: [],
                flatEntityToDelete: predicateGroups,
              },
              rowLevelPermissionPredicate: {
                flatEntityToCreate: [],
                flatEntityToUpdate: [],
                flatEntityToDelete: predicates,
              },
            },
          },
        );

      if (result.status === 'fail') {
        throw new WorkspaceMigrationBuilderException(
          result,
          `Failed to delete the row level permissions of application ${applicationUniversalIdentifier} requested role in workspace ${workspaceId}`,
        );
      }
    }
  }
}
