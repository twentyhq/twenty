import { Injectable, Logger } from '@nestjs/common';

import { msg } from '@lingui/core/macro';

import { type ApprovedPermissions } from 'twenty-shared/application';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { APPLICATION_GRANT_ROLE_DEPENDENCY_FLAT_ENTITY_MAPS_KEYS } from 'src/engine/core-modules/application/application-grant-role/constants/application-grant-role-dependency-flat-entity-maps-keys.constant';
import { buildApplicationGrantRoleFromToFlatEntityMaps } from 'src/engine/core-modules/application/application-grant-role/utils/build-application-grant-role-from-to-flat-entity-maps.util';
import { type ApplicationGrantRole } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role.type';
import { type ApplicationGrantRolePermissionsComparison } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions-comparison.type';
import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { EMPTY_GRANT_ROLE_PERMISSIONS } from 'src/engine/core-modules/application/application-grant-role/constants/empty-grant-role-permissions.constant';
import { addLegacyRowLevelPermissionRuleGrantsToGrantRoleObjectPermissions } from 'src/engine/core-modules/application/application-grant-role/utils/add-legacy-row-level-permission-rule-grants-to-grant-role-object-permissions.util';
import { ApplicationPermissionsApprovalHookService } from 'src/engine/core-modules/application/application-grant-role/services/application-permissions-approval-hook.service';
import { canApplicationHaveGrantRole } from 'src/engine/core-modules/application/application-grant-role/utils/can-application-have-grant-role.util';
import { computeApplicationGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/utils/compute-application-grant-role-permissions.util';
import { fromFlatRoleToGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/utils/from-flat-role-to-grant-role-permissions.util';
import { fromGrantRolePermissionsToApprovedPermissions } from 'src/engine/core-modules/application/application-grant-role/utils/from-grant-role-permissions-to-approved-permissions.util';
import { mergeApplicationGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/utils/merge-application-grant-role-permissions.util';
import { unionGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/utils/union-grant-role-permissions.util';
import { isApplicationGrantRoleApprovalRequired } from 'src/engine/core-modules/application/application-grant-role/utils/is-application-grant-role-approval-required.util';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { APPLICATION_LIFECYCLE_LOCK_OPTIONS } from 'src/engine/core-modules/application/application-install/constants/application-lifecycle-lock-options.constant';
import { buildApplicationLifecycleLockKey } from 'src/engine/core-modules/application/application-install/utils/build-application-lifecycle-lock-key.util';
import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { findActiveFlatApplicationById } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-id.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

// A grant role copies an application's requested role, see twentyhq/core-team-issues#3139
@Injectable()
export class ApplicationGrantRoleService {
  private readonly logger = new Logger(ApplicationGrantRoleService.name);

  constructor(
    private readonly applicationPermissionsApprovalHookService: ApplicationPermissionsApprovalHookService,
    private readonly applicationService: ApplicationService,
    private readonly cacheLockService: CacheLockService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
  ) {}

  async upsertGrantRole({
    workspaceId,
    applicationId,
    isFirstInstall,
    isRequestedRoleDeclaredWithLegacyProperties,
    previousRequestedPermissions,
  }: {
    workspaceId: string;
    applicationId: string;
    isFirstInstall: boolean;
    isRequestedRoleDeclaredWithLegacyProperties: boolean;
    previousRequestedPermissions?: GrantRolePermissions;
  }): Promise<{ hasPendingPermissions: boolean }> {
    const grantRole = await this.findGrantRole({ workspaceId, applicationId });

    if (!isDefined(grantRole)) {
      return { hasPendingPermissions: false };
    }

    const {
      flatApplication,
      workspaceCustomFlatApplication,
      requestedFlatRole,
      grantFlatRole,
    } = grantRole;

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

      return { hasPendingPermissions: false };
    }

    const permissionsComparison = await this.findGrantRolePermissionsComparison(
      {
        workspaceId,
        flatApplication,
        requestedFlatRole,
        grantFlatRole,
      },
    );

    const requestedPermissions = isRequestedRoleDeclaredWithLegacyProperties
      ? await this.addLegacyRowLevelPermissionRuleGrants({
          workspaceId,
          requestedFlatRole,
          requestedPermissions: permissionsComparison.requestedPermissions,
        })
      : permissionsComparison.requestedPermissions;

    const isApprovalRequired =
      !isFirstInstall &&
      (await this.isApprovalRequired({ workspaceId, grantRole }));

    const grantPermissions = !isApprovalRequired
      ? requestedPermissions
      : isDefined(previousRequestedPermissions)
        ? mergeApplicationGrantRolePermissions({
            ...permissionsComparison,
            previousRequestedPermissions,
            requestedPermissions,
          })
        : computeApplicationGrantRolePermissions({
            ...permissionsComparison,
            requestedPermissions,
          }).requestedPermissionsWithoutPending;

    await this.writeGrantRole({
      workspaceId,
      grantRole,
      requestedFlatRole,
      grantPermissions,
    });

    const { pendingPermissions } = computeApplicationGrantRolePermissions({
      ...permissionsComparison,
      requestedPermissions,
      grantPermissions,
    });

    return {
      hasPendingPermissions:
        isApprovalRequired && isDefined(pendingPermissions),
    };
  }

  async findRequestedApprovedPermissions({
    workspaceId,
    applicationId,
  }: {
    workspaceId: string;
    applicationId: string;
  }): Promise<ApprovedPermissions | null> {
    const requestedPermissions = await this.findRequestedPermissions({
      workspaceId,
      applicationId,
    });

    if (!isDefined(requestedPermissions)) {
      return null;
    }

    const { flatObjectMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
      ]);

    return fromGrantRolePermissionsToApprovedPermissions({
      permissions: requestedPermissions,
      objectUniversalIdentifiers: new Set(
        flatObjectMetadataMaps.universalIdentifiersByApplicationId[
          applicationId
        ] ?? [],
      ),
    });
  }

  // Read before the sync overwrites the requested role: the merge needs the previous request
  async findRequestedPermissions({
    workspaceId,
    applicationId,
  }: {
    workspaceId: string;
    applicationId: string;
  }): Promise<GrantRolePermissions | undefined> {
    const grantRole = await this.findGrantRole({ workspaceId, applicationId });

    if (!isDefined(grantRole?.requestedFlatRole)) {
      return undefined;
    }

    const { requestedPermissions } =
      await this.findGrantRolePermissionsComparison({
        workspaceId,
        flatApplication: grantRole.flatApplication,
        requestedFlatRole: grantRole.requestedFlatRole,
        grantFlatRole: grantRole.grantFlatRole,
      });

    return this.addLegacyRowLevelPermissionRuleGrants({
      workspaceId,
      requestedFlatRole: grantRole.requestedFlatRole,
      requestedPermissions,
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
    const grantRole = await this.findGrantRole({ workspaceId, applicationId });

    if (!isDefined(grantRole)) {
      throw new ApplicationException(
        `Application ${applicationId} has no requested role to approve`,
        ApplicationExceptionCode.APPLICATION_NOT_FOUND,
      );
    }

    await this.cacheLockService.withLock(
      () =>
        this.approvePendingPermissionsInner({
          workspaceId,
          applicationId,
          applicationVersion,
        }),
      buildApplicationLifecycleLockKey({
        workspaceId,
        universalIdentifier: grantRole.flatApplication.universalIdentifier,
      }),
      APPLICATION_LIFECYCLE_LOCK_OPTIONS,
    );
  }

  private async approvePendingPermissionsInner({
    workspaceId,
    applicationId,
    applicationVersion,
  }: {
    workspaceId: string;
    applicationId: string;
    applicationVersion: string;
  }): Promise<void> {
    const grantRole = await this.findGrantRole({ workspaceId, applicationId });

    if (!isDefined(grantRole?.requestedFlatRole)) {
      throw new ApplicationException(
        `Application ${applicationId} has no requested role to approve`,
        ApplicationExceptionCode.APPLICATION_NOT_FOUND,
      );
    }

    const { flatApplication, requestedFlatRole, grantFlatRole } = grantRole;

    const { version: installedVersion } =
      await this.applicationService.findOneApplicationOrThrow({
        id: applicationId,
        workspaceId,
      });

    if (installedVersion !== applicationVersion) {
      throw new ApplicationException(
        `Application ${applicationId} is no longer at version ${applicationVersion}`,
        ApplicationExceptionCode.INVALID_INPUT,
        {
          userFriendlyMessage: msg`This app was upgraded since you reviewed its permissions. Review them again before approving.`,
        },
      );
    }

    const permissionsComparison = await this.findGrantRolePermissionsComparison(
      {
        workspaceId,
        flatApplication,
        requestedFlatRole,
        grantFlatRole,
      },
    );

    const { pendingPermissions } = computeApplicationGrantRolePermissions(
      permissionsComparison,
    );

    if (
      !(await this.isApprovalPending({ workspaceId, grantRole })) ||
      !isDefined(pendingPermissions)
    ) {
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
      grantRole,
      requestedFlatRole,
      grantPermissions: unionGrantRolePermissions(
        permissionsComparison.grantPermissions,
        permissionsComparison.requestedPermissions,
      ),
    });

    await this.applicationPermissionsApprovalHookService.enqueuePermissionsApprovalHook(
      {
        workspaceId,
        flatApplication,
        approvedVersion: applicationVersion,
        approvedPermissions: pendingPermissions,
      },
    );
  }

  async findPendingPermissions({
    workspaceId,
    applicationId,
  }: {
    workspaceId: string;
    applicationId: string;
  }): Promise<ApprovedPermissions | null> {
    const grantRole = await this.findGrantRole({ workspaceId, applicationId });

    if (
      !isDefined(grantRole?.requestedFlatRole) ||
      !(await this.isApprovalPending({ workspaceId, grantRole }))
    ) {
      return null;
    }

    const permissionsComparison = await this.findGrantRolePermissionsComparison(
      {
        workspaceId,
        flatApplication: grantRole.flatApplication,
        requestedFlatRole: grantRole.requestedFlatRole,
        grantFlatRole: grantRole.grantFlatRole,
      },
    );

    const { pendingPermissions } = computeApplicationGrantRolePermissions(
      permissionsComparison,
    );

    return pendingPermissions;
  }

  async deleteGrantRole({
    workspaceId,
    applicationId,
  }: {
    workspaceId: string;
    applicationId: string;
  }): Promise<void> {
    const grantRole = await this.findGrantRole({ workspaceId, applicationId });

    if (!isDefined(grantRole?.grantFlatRole)) {
      return;
    }

    await this.deleteFlatGrantRole({
      workspaceId,
      grantFlatRole: grantRole.grantFlatRole,
      workspaceCustomFlatApplication: grantRole.workspaceCustomFlatApplication,
    });
  }

  private async isApprovalRequired({
    workspaceId,
    grantRole: { flatApplication, workspaceCustomFlatApplication },
  }: {
    workspaceId: string;
    grantRole: ApplicationGrantRole;
  }): Promise<boolean> {
    const { featureFlagsMap } = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      ['featureFlagsMap'],
    );

    return (
      (featureFlagsMap[FeatureFlagKey.IS_APPLICATION_GRANT_APPROVAL_ENABLED] ??
        false) &&
      isApplicationGrantRoleApprovalRequired({
        flatApplication,
        workspaceCustomApplicationUniversalIdentifier:
          workspaceCustomFlatApplication.universalIdentifier,
      })
    );
  }

  private async isApprovalPending({
    workspaceId,
    grantRole,
  }: {
    workspaceId: string;
    grantRole: ApplicationGrantRole;
  }): Promise<boolean> {
    return (
      isDefined(grantRole.grantFlatRole) &&
      (await this.isApprovalRequired({ workspaceId, grantRole }))
    );
  }

  private async writeGrantRole({
    workspaceId,
    grantRole: {
      flatApplication,
      workspaceCustomFlatApplication,
      grantFlatRole,
      grantFlatRoleTarget,
    },
    requestedFlatRole,
    grantPermissions,
  }: {
    workspaceId: string;
    grantRole: ApplicationGrantRole;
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
              flatEntityMaps: dependencyFlatEntityMaps,
              flatAgentChatChannelRoleMaps:
                dependencyFlatEntityMaps.flatAgentChatChannelRoleMaps,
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

  private async findGrantRole({
    workspaceId,
    applicationId,
  }: {
    workspaceId: string;
    applicationId: string;
  }): Promise<ApplicationGrantRole | undefined> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const {
      flatApplicationMaps,
      flatRoleTargetByApplicationIdMaps,
      flatRoleMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatApplicationMaps',
      'flatRoleTargetByApplicationIdMaps',
      'flatRoleMaps',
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

    return {
      flatApplication,
      workspaceCustomFlatApplication,
      requestedFlatRole: isDefined(flatApplication.requestedRoleId)
        ? findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: flatApplication.requestedRoleId,
            flatEntityMaps: flatRoleMaps,
          })
        : undefined,
      grantFlatRole: isDefined(grantFlatRoleTarget)
        ? findFlatEntityByUniversalIdentifier({
            universalIdentifier: grantFlatRoleTarget.roleUniversalIdentifier,
            flatEntityMaps: flatRoleMaps,
          })
        : undefined,
      grantFlatRoleTarget,
    };
  }

  private async findGrantRolePermissionsComparison({
    workspaceId,
    flatApplication,
    requestedFlatRole,
    grantFlatRole,
  }: {
    workspaceId: string;
    flatApplication: FlatApplication;
    requestedFlatRole: FlatRole;
    grantFlatRole: FlatRole | undefined;
  }): Promise<ApplicationGrantRolePermissionsComparison> {
    const {
      flatObjectMetadataMaps,
      flatObjectPermissionMaps,
      flatRolePermissionFlagMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatObjectMetadataMaps',
      'flatObjectPermissionMaps',
      'flatRolePermissionFlagMaps',
    ]);

    return {
      requestedPermissions: fromFlatRoleToGrantRolePermissions({
        flatRole: requestedFlatRole,
        flatObjectPermissionMaps,
        flatRolePermissionFlagMaps,
      }),
      grantPermissions: isDefined(grantFlatRole)
        ? fromFlatRoleToGrantRolePermissions({
            flatRole: grantFlatRole,
            flatObjectPermissionMaps,
            flatRolePermissionFlagMaps,
          })
        : EMPTY_GRANT_ROLE_PERMISSIONS,
      ownObjectUniversalIdentifiers: new Set(
        flatObjectMetadataMaps.universalIdentifiersByApplicationId[
          flatApplication.id
        ] ?? [],
      ),
    };
  }

  // TODO(@charlesBochet): remove with the legacy role properties
  private async addLegacyRowLevelPermissionRuleGrants({
    workspaceId,
    requestedFlatRole,
    requestedPermissions,
  }: {
    workspaceId: string;
    requestedFlatRole: FlatRole;
    requestedPermissions: GrantRolePermissions;
  }): Promise<GrantRolePermissions> {
    const { flatRowLevelPermissionRuleMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatRowLevelPermissionRuleMaps',
      ]);

    return {
      ...requestedPermissions,
      objectPermissions:
        addLegacyRowLevelPermissionRuleGrantsToGrantRoleObjectPermissions({
          grantRoleFlatObjectPermissions:
            requestedPermissions.objectPermissions,
          requestedRoleFlatRowLevelPermissionRules:
            requestedFlatRole.rowLevelPermissionRuleUniversalIdentifiers
              .map(
                (ruleUniversalIdentifier) =>
                  flatRowLevelPermissionRuleMaps.byUniversalIdentifier[
                    ruleUniversalIdentifier
                  ],
              )
              .filter(isDefined),
          buildGrantRoleFlatObjectPermission: ({
            objectMetadataUniversalIdentifier,
            grants,
          }) => ({ objectMetadataUniversalIdentifier, ...grants }),
        }),
    };
  }
}
