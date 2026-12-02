import { Command } from 'nest-commander';
import { getObjectPermissionUniversalIdentifier } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { findMarketplaceFlatApplications } from 'src/database/commands/upgrade-version-command/2-66/utils/find-marketplace-flat-applications.util';
import {
  findOutsideHolderFlatRoleTargets,
  selectMarketplaceApplicationRoles,
} from 'src/database/commands/upgrade-version-command/2-66/utils/select-marketplace-application-roles.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { type FlatFieldPermission } from 'src/engine/metadata-modules/flat-field-permission/types/flat-field-permission.type';
import { type FlatObjectPermission } from 'src/engine/metadata-modules/flat-object-permission/types/flat-object-permission.type';
import { type FlatRowLevelPermissionPredicateGroup } from 'src/engine/metadata-modules/row-level-permission-predicate/types/flat-row-level-permission-predicate-group.type';
import { type FlatRowLevelPermissionPredicate } from 'src/engine/metadata-modules/row-level-permission-predicate/types/flat-row-level-permission-predicate.type';
import { type FlatRowLevelPermissionRule } from 'src/engine/metadata-modules/row-level-permission-predicate/types/flat-row-level-permission-rule.type';
import { getChannelRecordRuleUniversalIdentifier } from 'src/engine/permissions/channel-visibility/utils/get-channel-record-rule-universal-identifier.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

const CHANNEL_RECORD_RULES = [
  {
    ruleUniversalIdentifierSeed: 'attachmentNotOfMessage',
    objectUniversalIdentifier: STANDARD_OBJECTS.attachment.universalIdentifier,
  },
  {
    ruleUniversalIdentifierSeed: 'callRecordingNotOfCalendarEvent',
    objectUniversalIdentifier:
      STANDARD_OBJECTS.callRecording.universalIdentifier,
  },
] as const;

type RequestedRoleRowLevelPermissionEntities = {
  objectPermissions: FlatObjectPermission[];
  fieldPermissions: FlatFieldPermission[];
  rules: FlatRowLevelPermissionRule[];
  predicateGroups: FlatRowLevelPermissionPredicateGroup[];
  predicates: FlatRowLevelPermissionPredicate[];
};

@RegisteredWorkspaceCommand('2.67.0', 1796204518874)
@Command({
  name: 'upgrade:2-67:remove-row-level-permissions-from-application-requested-roles',
  description:
    'Delete the row level permissions of application requested roles held by no workspace member, which the engine never applies, with the attachment and call recording object permissions the 2.64 upgrade created with its rules',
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
      flatAgentMaps,
      flatObjectPermissionMaps,
      flatFieldPermissionMaps,
      flatRowLevelPermissionRuleMaps,
      flatRowLevelPermissionPredicateGroupMaps,
      flatRowLevelPermissionPredicateMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatApplicationMaps',
      'flatRoleMaps',
      'flatRoleTargetMaps',
      'flatAgentMaps',
      'flatObjectPermissionMaps',
      'flatFieldPermissionMaps',
      'flatRowLevelPermissionRuleMaps',
      'flatRowLevelPermissionPredicateGroupMaps',
      'flatRowLevelPermissionPredicateMaps',
    ]);

    const entitiesByApplicationUniversalIdentifier = new Map<
      string,
      RequestedRoleRowLevelPermissionEntities
    >();

    const requestedFlatRoles = findMarketplaceFlatApplications({
      flatApplicationMaps,
      workspaceCustomApplicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
    }).flatMap((flatApplication) => {
      const { requestedAndAgentFlatRoles, ownAgentUniversalIdentifiers } =
        selectMarketplaceApplicationRoles({
          flatApplication,
          flatRoleMaps,
          flatRoleTargetMaps,
          flatAgentMaps,
        });

      return requestedAndAgentFlatRoles.filter(
        (flatRole) =>
          flatRole.id === flatApplication.requestedRoleId &&
          findOutsideHolderFlatRoleTargets({
            flatRole,
            flatRoleTargetMaps,
            ownAgentUniversalIdentifiers,
          }).length === 0,
      );
    });

    for (const flatRole of requestedFlatRoles) {
      const {
        universalIdentifier: roleUniversalIdentifier,
        applicationUniversalIdentifier,
      } = flatRole;
      const pickExisting = <TFlatEntity>(
        flatEntityMaps: {
          byUniversalIdentifier: Partial<Record<string, TFlatEntity>>;
        },
        universalIdentifiers: string[],
      ): TFlatEntity[] =>
        universalIdentifiers
          .map(
            (universalIdentifier) =>
              flatEntityMaps.byUniversalIdentifier[universalIdentifier],
          )
          .filter(isDefined);

      const rules = pickExisting(
        flatRowLevelPermissionRuleMaps,
        flatRole.rowLevelPermissionRuleUniversalIdentifiers,
      );
      const predicateGroups = pickExisting(
        flatRowLevelPermissionPredicateGroupMaps,
        flatRole.rowLevelPermissionPredicateGroupUniversalIdentifiers,
      );
      const predicates = pickExisting(
        flatRowLevelPermissionPredicateMaps,
        flatRole.rowLevelPermissionPredicateUniversalIdentifiers,
      );

      const fieldPermissions = pickExisting(
        flatFieldPermissionMaps,
        flatRole.fieldPermissionUniversalIdentifiers,
      ).filter(
        (fieldPermission) =>
          isDefined(fieldPermission.rowLevelPermissionRuleUniversalIdentifier) ||
          isDefined(
            fieldPermission.rowLevelPermissionPredicateGroupUniversalIdentifier,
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

      const objectPermissions = CHANNEL_RECORD_RULES.filter(
        ({ ruleUniversalIdentifierSeed }) =>
          isDefined(
            flatRowLevelPermissionRuleMaps.byUniversalIdentifier[
              getChannelRecordRuleUniversalIdentifier({
                ruleUniversalIdentifierSeed,
                roleUniversalIdentifier,
                kind: 'rule',
              })
            ],
          ),
      )
        .map(
          ({ objectUniversalIdentifier }) =>
            flatObjectPermissionMaps.byUniversalIdentifier[
              getObjectPermissionUniversalIdentifier({
                applicationUniversalIdentifier,
                roleUniversalIdentifier,
                objectUniversalIdentifier,
              })
            ],
        )
        .filter(isDefined);

      const entities = entitiesByApplicationUniversalIdentifier.get(
        applicationUniversalIdentifier,
      ) ?? {
        objectPermissions: [],
        fieldPermissions: [],
        rules: [],
        predicateGroups: [],
        predicates: [],
      };

      entitiesByApplicationUniversalIdentifier.set(
        applicationUniversalIdentifier,
        entities,
      );

      entities.objectPermissions.push(...objectPermissions);
      entities.fieldPermissions.push(...fieldPermissions);
      entities.rules.push(...rules);
      entities.predicateGroups.push(...predicateGroups);
      entities.predicates.push(...predicates);
    }

    for (const [
      applicationUniversalIdentifier,
      { objectPermissions, fieldPermissions, rules, predicateGroups, predicates },
    ] of entitiesByApplicationUniversalIdentifier) {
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
