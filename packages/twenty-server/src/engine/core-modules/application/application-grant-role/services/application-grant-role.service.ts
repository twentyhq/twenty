import { Injectable, Logger } from '@nestjs/common';

import { msg } from '@lingui/core/macro';

import { isDefined } from 'twenty-shared/utils';

import { APPLICATION_GRANT_ROLE_DEPENDENCY_FLAT_ENTITY_MAPS_KEYS } from 'src/engine/core-modules/application/application-grant-role/constants/application-grant-role-dependency-flat-entity-maps-keys.constant';
import { buildApplicationGrantRoleFromToFlatEntityMaps } from 'src/engine/core-modules/application/application-grant-role/utils/build-application-grant-role-from-to-flat-entity-maps.util';
import { type ApplicationGrantRoleSources } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-sources.type';
import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { EMPTY_GRANT_ROLE_PERMISSIONS } from 'src/engine/core-modules/application/application-grant-role/constants/empty-grant-role-permissions.constant';
import { addLegacyRowLevelPermissionRuleGrantsToGrantRoleObjectPermissions } from 'src/engine/core-modules/application/application-grant-role/utils/add-legacy-row-level-permission-rule-grants-to-grant-role-object-permissions.util';
import { canApplicationHaveGrantRole } from 'src/engine/core-modules/application/application-grant-role/utils/can-application-have-grant-role.util';
import { computeApplicationGrantRolePendingPermissions } from 'src/engine/core-modules/application/application-grant-role/utils/compute-application-grant-role-pending-permissions.util';
import { computeApprovedApplicationGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/utils/compute-approved-application-grant-role-permissions.util';
import { fromFlatRoleToGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/utils/from-flat-role-to-grant-role-permissions.util';
import { hasApplicationGrantRolePendingPermissions } from 'src/engine/core-modules/application/application-grant-role/utils/has-application-grant-role-pending-permissions.util';
import { isApplicationGrantRoleApprovalRequired } from 'src/engine/core-modules/application/application-grant-role/utils/is-application-grant-role-approval-required.util';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { findActiveFlatApplicationById } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-id.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

// A grant role copies an application's requested role, except what a marketplace upgrade
// widens beyond the grant, which waits for an approval. See twentyhq/core-team-issues#3146
@Injectable()
export class ApplicationGrantRoleService {
  private readonly logger = new Logger(ApplicationGrantRoleService.name);

  constructor(
    private readonly applicationService: ApplicationService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
  ) {}

  async upsertGrantRole({
    workspaceId,
    applicationId,
    isFirstInstall,
    isRequestedRoleDeclaredWithLegacyProperties,
  }: {
    workspaceId: string;
    applicationId: string;
    isFirstInstall: boolean;
    isRequestedRoleDeclaredWithLegacyProperties: boolean;
  }): Promise<void> {
    const grantRoleSources = await this.findGrantRoleSources({
      workspaceId,
      applicationId,
    });

    if (!isDefined(grantRoleSources)) {
      return;
    }

    const {
      flatApplication,
      workspaceCustomFlatApplication,
      requestedFlatRole,
      grantFlatRole,
      flatEntityMaps,
    } = grantRoleSources;

    if (!isDefined(requestedFlatRole)) {
      this.logger.log(
        `Application ${flatApplication.universalIdentifier} has no default role in workspace ${workspaceId}, it gets no grant role`,
      );

      if (isDefined(grantFlatRole)) {
        await this.deleteFlatGrantRole({
          workspaceId,
          grantFlatRole,
          workspaceCustomFlatApplication,
        });
      }

      return;
    }

    const requestedPermissions = fromFlatRoleToGrantRolePermissions({
      flatRole: requestedFlatRole,
      ...flatEntityMaps,
    });

    // TODO(@charlesBochet): remove with the legacy role properties
    const requestedPermissionsWithLegacyRuleGrants =
      isRequestedRoleDeclaredWithLegacyProperties
        ? {
            ...requestedPermissions,
            objectPermissions:
              addLegacyRowLevelPermissionRuleGrantsToGrantRoleObjectPermissions(
                {
                  grantRoleFlatObjectPermissions:
                    requestedPermissions.objectPermissions,
                  requestedRoleFlatRowLevelPermissionRules:
                    requestedFlatRole.rowLevelPermissionRuleUniversalIdentifiers
                      .map(
                        (ruleUniversalIdentifier) =>
                          flatEntityMaps.flatRowLevelPermissionRuleMaps
                            .byUniversalIdentifier[ruleUniversalIdentifier],
                      )
                      .filter(isDefined),
                  buildGrantRoleFlatObjectPermission: ({
                    objectMetadataUniversalIdentifier,
                    grants,
                  }) => ({ objectMetadataUniversalIdentifier, ...grants }),
                },
              ),
          }
        : requestedPermissions;

    // Only an install approves the request: an upgrade without a grant compares it with nothing
    const isApprovalRequired =
      !isFirstInstall &&
      isApplicationGrantRoleApprovalRequired({
        flatApplication,
        workspaceCustomApplicationUniversalIdentifier:
          workspaceCustomFlatApplication.universalIdentifier,
      });

    await this.writeGrantRole({
      workspaceId,
      grantRoleSources,
      requestedFlatRole,
      grantPermissions: isApprovalRequired
        ? computeApprovedApplicationGrantRolePermissions({
            requestedPermissions: requestedPermissionsWithLegacyRuleGrants,
            grantPermissions: isDefined(grantFlatRole)
              ? fromFlatRoleToGrantRolePermissions({
                  flatRole: grantFlatRole,
                  ...flatEntityMaps,
                })
              : EMPTY_GRANT_ROLE_PERMISSIONS,
            ownObjectUniversalIdentifiers:
              grantRoleSources.ownObjectUniversalIdentifiers,
          })
        : requestedPermissionsWithLegacyRuleGrants,
    });
  }

  async approvePendingPermissions({
    workspaceId,
    applicationId,
    applicationVersion,
  }: {
    workspaceId: string;
    applicationId: string;
    applicationVersion: string;
  }): Promise<void> {
    const grantRoleSources = await this.findGrantRoleSources({
      workspaceId,
      applicationId,
    });

    if (!isDefined(grantRoleSources?.requestedFlatRole)) {
      throw new ApplicationException(
        `Application ${applicationId} has no requested role to approve`,
        ApplicationExceptionCode.APPLICATION_NOT_FOUND,
      );
    }

    if (grantRoleSources.flatApplication.version !== applicationVersion) {
      throw new ApplicationException(
        `Application ${applicationId} is no longer at version ${applicationVersion}`,
        ApplicationExceptionCode.INVALID_INPUT,
        {
          userFriendlyMessage: msg`This app was upgraded since you reviewed its permissions. Review them again before approving.`,
        },
      );
    }

    if (!isDefined(this.computePendingPermissions(grantRoleSources))) {
      throw new ApplicationException(
        `Application ${applicationId} has no pending permissions to approve`,
        ApplicationExceptionCode.INVALID_INPUT,
        {
          userFriendlyMessage: msg`This app has no pending permissions to approve.`,
        },
      );
    }

    await this.writeGrantRole({
      workspaceId,
      grantRoleSources,
      requestedFlatRole: grantRoleSources.requestedFlatRole,
      grantPermissions: fromFlatRoleToGrantRolePermissions({
        flatRole: grantRoleSources.requestedFlatRole,
        ...grantRoleSources.flatEntityMaps,
      }),
    });
  }

  async findPendingPermissions({
    workspaceId,
    applicationId,
  }: {
    workspaceId: string;
    applicationId: string;
  }): Promise<GrantRolePermissions | null> {
    const grantRoleSources = await this.findGrantRoleSources({
      workspaceId,
      applicationId,
    });

    return isDefined(grantRoleSources)
      ? this.computePendingPermissions(grantRoleSources)
      : null;
  }

  private computePendingPermissions({
    flatApplication,
    workspaceCustomFlatApplication,
    requestedFlatRole,
    grantFlatRole,
    flatEntityMaps,
    ownObjectUniversalIdentifiers,
  }: ApplicationGrantRoleSources): GrantRolePermissions | null {
    if (
      !isDefined(requestedFlatRole) ||
      !isDefined(grantFlatRole) ||
      !isApplicationGrantRoleApprovalRequired({
        flatApplication,
        workspaceCustomApplicationUniversalIdentifier:
          workspaceCustomFlatApplication.universalIdentifier,
      })
    ) {
      return null;
    }

    const pendingPermissions = computeApplicationGrantRolePendingPermissions({
      requestedPermissions: fromFlatRoleToGrantRolePermissions({
        flatRole: requestedFlatRole,
        ...flatEntityMaps,
      }),
      grantPermissions: fromFlatRoleToGrantRolePermissions({
        flatRole: grantFlatRole,
        ...flatEntityMaps,
      }),
      ownObjectUniversalIdentifiers,
    });

    return hasApplicationGrantRolePendingPermissions(pendingPermissions)
      ? pendingPermissions
      : null;
  }

  private async writeGrantRole({
    workspaceId,
    grantRoleSources: {
      flatApplication,
      workspaceCustomFlatApplication,
      grantFlatRole,
      grantFlatRoleTarget,
      flatEntityMaps,
    },
    requestedFlatRole,
    grantPermissions,
  }: {
    workspaceId: string;
    grantRoleSources: ApplicationGrantRoleSources;
    requestedFlatRole: FlatRole;
    grantPermissions: GrantRolePermissions;
  }): Promise<void> {
    const {
      featureFlagsMap,
      billingEntitlements,
      ...dependencyFlatEntityMaps
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      ...APPLICATION_GRANT_ROLE_DEPENDENCY_FLAT_ENTITY_MAPS_KEYS,
      'flatAgentChatChannelMaps',
      'flatAgentChatChannelRoleMaps',
      'featureFlagsMap',
      'billingEntitlements',
    ]);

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
          fromToAllFlatEntityMaps:
            buildApplicationGrantRoleFromToFlatEntityMaps({
              targetFlatApplication: flatApplication,
              requestedFlatRole,
              existingGrantRole:
                isDefined(grantFlatRole) && isDefined(grantFlatRoleTarget)
                  ? {
                      flatRole: grantFlatRole,
                      flatRoleTarget: grantFlatRoleTarget,
                    }
                  : undefined,
              workspaceCustomApplicationUniversalIdentifier:
                workspaceCustomFlatApplication.universalIdentifier,
              flatEntityMaps,
              grantPermissions,
              now: new Date().toISOString(),
            }),
          // The builder mutates these maps, so it must not get the cache's own
          dependencyAllFlatEntityMaps: structuredClone(
            dependencyFlatEntityMaps,
          ),
          additionalCacheDataMaps: { featureFlagsMap, billingEntitlements },
        },
      );

    if (result.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        result,
        'Validation errors occurred while writing an application grant role',
      );
    }
  }

  async deleteGrantRole({
    workspaceId,
    applicationId,
  }: {
    workspaceId: string;
    applicationId: string;
  }): Promise<void> {
    const grantRoleSources = await this.findGrantRoleSources({
      workspaceId,
      applicationId,
    });

    if (!isDefined(grantRoleSources?.grantFlatRole)) {
      return;
    }

    await this.deleteFlatGrantRole({
      workspaceId,
      grantFlatRole: grantRoleSources.grantFlatRole,
      workspaceCustomFlatApplication:
        grantRoleSources.workspaceCustomFlatApplication,
    });
  }

  private async deleteFlatGrantRole({
    workspaceId,
    grantFlatRole,
    workspaceCustomFlatApplication,
  }: {
    workspaceId: string;
    grantFlatRole: FlatRole;
    workspaceCustomFlatApplication: Pick<
      FlatApplication,
      'universalIdentifier'
    >;
  }): Promise<void> {
    const result =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          workspaceId,
          isSystemBuild: true,
          applicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
          allFlatEntityOperationByMetadataName: {
            role: {
              flatEntityToCreate: [],
              flatEntityToUpdate: [],
              flatEntityToDelete: [grantFlatRole],
            },
          },
        },
      );

    if (result.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        result,
        'Validation errors occurred while deleting an application grant role',
      );
    }
  }

  private async findGrantRoleSources({
    workspaceId,
    applicationId,
  }: {
    workspaceId: string;
    applicationId: string;
  }): Promise<ApplicationGrantRoleSources | undefined> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const {
      flatApplicationMaps,
      flatRoleTargetByApplicationIdMaps,
      flatObjectMetadataMaps,
      ...flatEntityMaps
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatApplicationMaps',
      'flatRoleTargetByApplicationIdMaps',
      'flatObjectMetadataMaps',
      'flatRoleMaps',
      'flatRoleTargetMaps',
      'flatObjectPermissionMaps',
      'flatFieldPermissionMaps',
      'flatRolePermissionFlagMaps',
      'flatRowLevelPermissionPredicateMaps',
      'flatRowLevelPermissionPredicateGroupMaps',
      'flatRowLevelPermissionRuleMaps',
    ]);

    const flatApplication = findActiveFlatApplicationById(
      flatApplicationMaps,
      applicationId,
    );

    if (
      !isDefined(flatApplication) ||
      !canApplicationHaveGrantRole({
        flatApplication,
        workspaceCustomApplicationId: workspaceCustomFlatApplication.id,
      })
    ) {
      return undefined;
    }

    const grantFlatRoleTarget =
      flatRoleTargetByApplicationIdMaps[flatApplication.id];

    const grantFlatRole = isDefined(grantFlatRoleTarget)
      ? findFlatEntityByUniversalIdentifier({
          universalIdentifier: grantFlatRoleTarget.roleUniversalIdentifier,
          flatEntityMaps: flatEntityMaps.flatRoleMaps,
        })
      : undefined;

    const requestedFlatRole = isDefined(flatApplication.requestedRoleId)
      ? findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: flatApplication.requestedRoleId,
          flatEntityMaps: flatEntityMaps.flatRoleMaps,
        })
      : undefined;

    return {
      flatApplication,
      workspaceCustomFlatApplication,
      requestedFlatRole,
      grantFlatRole,
      grantFlatRoleTarget,
      flatEntityMaps,
      ownObjectUniversalIdentifiers: new Set(
        flatObjectMetadataMaps.universalIdentifiersByApplicationId[
          flatApplication.id
        ] ?? [],
      ),
    };
  }
}
