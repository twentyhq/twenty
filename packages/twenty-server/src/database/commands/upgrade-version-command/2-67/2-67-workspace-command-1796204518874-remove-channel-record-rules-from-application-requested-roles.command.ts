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

type ApplicationRoleChannelRecordRuleEntities = {
  objectPermissions: FlatObjectPermission[];
  rules: FlatRowLevelPermissionRule[];
  predicateGroups: FlatRowLevelPermissionPredicateGroup[];
  predicates: FlatRowLevelPermissionPredicate[];
};

@RegisteredWorkspaceCommand('2.67.0', 1796204518874)
@Command({
  name: 'upgrade:2-67:remove-channel-record-rules-from-application-requested-roles',
  description:
    'Delete the attachment and call recording channel record rules the 2.64 upgrade wrote on application requested roles held by no workspace member, with the object permissions it created for them',
})
export class RemoveChannelRecordRulesFromApplicationRequestedRolesCommand extends ProvisionedWorkspaceCommandRunner {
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
      flatRowLevelPermissionRuleMaps,
      flatRowLevelPermissionPredicateGroupMaps,
      flatRowLevelPermissionPredicateMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatApplicationMaps',
      'flatRoleMaps',
      'flatRoleTargetMaps',
      'flatAgentMaps',
      'flatObjectPermissionMaps',
      'flatRowLevelPermissionRuleMaps',
      'flatRowLevelPermissionPredicateGroupMaps',
      'flatRowLevelPermissionPredicateMaps',
    ]);

    const entitiesByApplicationUniversalIdentifier = new Map<
      string,
      ApplicationRoleChannelRecordRuleEntities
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

    for (const {
      universalIdentifier: roleUniversalIdentifier,
      applicationUniversalIdentifier,
    } of requestedFlatRoles) {
      for (const {
        ruleUniversalIdentifierSeed,
        objectUniversalIdentifier,
      } of CHANNEL_RECORD_RULES) {
        const buildUniversalIdentifier = (
          kind: 'rule' | 'group' | 'predicate',
        ) =>
          getChannelRecordRuleUniversalIdentifier({
            ruleUniversalIdentifierSeed,
            roleUniversalIdentifier,
            kind,
          });

        const rule =
          flatRowLevelPermissionRuleMaps.byUniversalIdentifier[
            buildUniversalIdentifier('rule')
          ];

        if (!isDefined(rule)) {
          continue;
        }

        const entities = entitiesByApplicationUniversalIdentifier.get(
          applicationUniversalIdentifier,
        ) ?? {
          objectPermissions: [],
          rules: [],
          predicateGroups: [],
          predicates: [],
        };

        entitiesByApplicationUniversalIdentifier.set(
          applicationUniversalIdentifier,
          entities,
        );

        entities.rules.push(rule);

        const predicateGroup =
          flatRowLevelPermissionPredicateGroupMaps.byUniversalIdentifier[
            buildUniversalIdentifier('group')
          ];
        const predicate =
          flatRowLevelPermissionPredicateMaps.byUniversalIdentifier[
            buildUniversalIdentifier('predicate')
          ];
        const objectPermission =
          flatObjectPermissionMaps.byUniversalIdentifier[
            getObjectPermissionUniversalIdentifier({
              applicationUniversalIdentifier,
              roleUniversalIdentifier,
              objectUniversalIdentifier,
            })
          ];

        if (isDefined(predicateGroup)) {
          entities.predicateGroups.push(predicateGroup);
        }

        if (isDefined(predicate)) {
          entities.predicates.push(predicate);
        }

        if (isDefined(objectPermission)) {
          entities.objectPermissions.push(objectPermission);
        }
      }
    }

    for (const [
      applicationUniversalIdentifier,
      { objectPermissions, rules, predicateGroups, predicates },
    ] of entitiesByApplicationUniversalIdentifier) {
      this.logger.log(
        `${options.dryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: deleting ${rules.length} channel record rule(s) and ${objectPermissions.length} object permission(s) from the roles of application ${applicationUniversalIdentifier}`,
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
          `Failed to delete the channel record rules of application ${applicationUniversalIdentifier} roles in workspace ${workspaceId}`,
        );
      }
    }
  }
}
