import { Injectable, Logger } from '@nestjs/common';

import { msg } from '@lingui/core/macro';

import {
  type ApprovedPermissions,
  type DeclaredRoleGrants,
  type RolePermissionGrants,
  restrictGrants,
} from 'twenty-shared/application';
import {
  PermissionFlagType,
  SystemPermissionFlag,
} from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { APPLICATION_GRANT_ROLE_DEPENDENCY_FLAT_ENTITY_MAPS_KEYS } from 'src/engine/core-modules/application/application-grant-role/constants/application-grant-role-dependency-flat-entity-maps-keys.constant';
import { IS_PERMISSION_FLAG_KEPT_BY_LIMITED_OAUTH_CLIENT } from 'src/engine/core-modules/application/application-grant-role/constants/is-permission-flag-kept-by-limited-oauth-client.constant';
import { buildApplicationGrantRoleFromToFlatEntityMaps } from 'src/engine/core-modules/application/application-grant-role/utils/build-application-grant-role-from-to-flat-entity-maps.util';
import { type OAuthClientRecordsLimit } from 'src/engine/core-modules/application/application-grant-role/types/oauth-client-records-limit.type';
import { type ApplicationGrantRole } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role.type';
import { type ApplicationGrantRolePermissionsComparison } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions-comparison.type';
import { ApplicationPermissionsApprovalHookService } from 'src/engine/core-modules/application/application-grant-role/services/application-permissions-approval-hook.service';
import { computeApplicationGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/utils/compute-application-grant-role-permissions.util';
import { fromFlatRoleToRolePermissionGrants } from 'src/engine/core-modules/application/application-grant-role/utils/from-flat-role-to-role-permission-grants.util';
import { isApplicationGrantRoleApprovalRequired } from 'src/engine/core-modules/application/application-grant-role/utils/is-application-grant-role-approval-required.util';
import { mergeApplicationGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/utils/merge-application-grant-role-permissions.util';
import { unionGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/utils/union-grant-role-permissions.util';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { APPLICATION_LIFECYCLE_LOCK_OPTIONS } from 'src/engine/core-modules/application/application-install/constants/application-lifecycle-lock-options.constant';
import { buildApplicationLifecycleLockKey } from 'src/engine/core-modules/application/application-install/utils/build-application-lifecycle-lock-key.util';
import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';
import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { findFlatRoleTargetFromForeignKey } from 'src/engine/metadata-modules/flat-role-target/utils/find-flat-role-target-from-foreign-key.util';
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
    private readonly featureFlagService: FeatureFlagService,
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
    previousRequestedPermissions?: DeclaredRoleGrants;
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
        isRequestedRoleDeclaredWithLegacyProperties,
      },
    );

    const isApprovalRequired =
      !isFirstInstall && this.isApprovalRequired(grantRole);

    const { pendingPermissions, requestedPermissionsWithoutPending } =
      computeApplicationGrantRolePermissions(permissionsComparison);

    const getGrantPermissions = (): RolePermissionGrants => {
      if (!isApprovalRequired) {
        const { requestedPermissions } = permissionsComparison;

        return restrictGrants({
          requested: requestedPermissions,
          granted: requestedPermissions,
        });
      }

      if (!isDefined(previousRequestedPermissions)) {
        return requestedPermissionsWithoutPending;
      }

      return mergeApplicationGrantRolePermissions({
        ...permissionsComparison,
        previousRequestedPermissions,
      });
    };

    await this.writeGrantRole({
      workspaceId,
      grantRole,
      requestedFlatRole,
      grantPermissions: getGrantPermissions(),
    });

    return {
      hasPendingPermissions:
        isApprovalRequired && isDefined(pendingPermissions),
    };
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

    if (!this.isApprovalPending(grantRole) || !isDefined(pendingPermissions)) {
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
      grantPermissions: unionGrantRolePermissions(permissionsComparison),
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

  async findRequestedPermissions({
    workspaceId,
    applicationId,
  }: {
    workspaceId: string;
    applicationId: string;
  }): Promise<DeclaredRoleGrants | undefined> {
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

    return requestedPermissions;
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
      !this.isApprovalPending(grantRole)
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

  async findOAuthClientRecordsLimit({
    workspaceId,
    applicationId,
  }: {
    workspaceId: string;
    applicationId: string;
  }): Promise<OAuthClientRecordsLimit | null> {
    const grantRole = await this.findGrantRole({ workspaceId, applicationId });

    if (
      !isDefined(grantRole?.grantFlatRole) ||
      !isOAuthOnlyApplication(grantRole.flatApplication)
    ) {
      return null;
    }

    const { grantFlatRole } = grantRole;
    const { flatObjectPermissionMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectPermissionMaps',
      ]);

    return {
      canReadAllRecords: grantFlatRole.canReadAllObjectRecords,
      canCreateAllRecords: grantFlatRole.canCreateAllObjectRecords,
      canUpdateAllRecords: grantFlatRole.canUpdateAllObjectRecords,
      canSoftDeleteAllRecords: grantFlatRole.canSoftDeleteAllObjectRecords,
      canDestroyAllRecords: grantFlatRole.canDestroyAllObjectRecords,
      objects: grantFlatRole.objectPermissionUniversalIdentifiers
        .map(
          (universalIdentifier) =>
            flatObjectPermissionMaps.byUniversalIdentifier[universalIdentifier],
        )
        .filter(isDefined)
        .map((flatObjectPermission) => ({
          objectUniversalIdentifier:
            flatObjectPermission.objectMetadataUniversalIdentifier,
          canReadAllRecords: flatObjectPermission.canReadObjectRecords,
          canCreateAllRecords: flatObjectPermission.canCreateObjectRecords,
          canUpdateAllRecords: flatObjectPermission.canUpdateObjectRecords,
          canSoftDeleteAllRecords:
            flatObjectPermission.canSoftDeleteObjectRecords,
          canDestroyAllRecords: flatObjectPermission.canDestroyObjectRecords,
        })),
    };
  }

  // An OAuth client acts with its member's rights, so its role only takes some away: records, and
  // the permissions that would get around the limit. There is no role while no record is limited.
  async saveOAuthClientRecordsLimit({
    workspaceId,
    applicationId,
    recordsLimit,
  }: {
    workspaceId: string;
    applicationId: string;
    recordsLimit: OAuthClientRecordsLimit;
  }): Promise<void> {
    if (
      !(await this.featureFlagService.isFeatureEnabled(
        FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED,
        workspaceId,
      ))
    ) {
      throw new ApplicationException(
        'Editing what an application can access is not enabled',
        ApplicationExceptionCode.FORBIDDEN,
      );
    }

    const { universalIdentifier } =
      await this.applicationService.findOneApplicationOrThrow({
        id: applicationId,
        workspaceId,
      });

    await this.cacheLockService.withLock(
      () =>
        this.saveOAuthClientRecordsLimitInner({
          workspaceId,
          applicationId,
          recordsLimit,
        }),
      buildApplicationLifecycleLockKey({ workspaceId, universalIdentifier }),
      APPLICATION_LIFECYCLE_LOCK_OPTIONS,
    );
  }

  private async saveOAuthClientRecordsLimitInner({
    workspaceId,
    applicationId,
    recordsLimit,
  }: {
    workspaceId: string;
    applicationId: string;
    recordsLimit: OAuthClientRecordsLimit;
  }): Promise<void> {
    const grantRole = await this.findGrantRole({ workspaceId, applicationId });

    if (
      !isDefined(grantRole) ||
      !isOAuthOnlyApplication(grantRole.flatApplication)
    ) {
      throw new ApplicationException(
        `Application ${applicationId} is not an OAuth client`,
        ApplicationExceptionCode.INVALID_INPUT,
      );
    }

    const { objects, ...allObjectsPermissions } = recordsLimit;
    const isLimited = [allObjectsPermissions, ...objects].some((permissions) =>
      Object.values(permissions).includes(false),
    );

    if (!isLimited) {
      return this.deleteGrantRole({ workspaceId, applicationId });
    }

    await this.writeGrantRole({
      workspaceId,
      grantRole,
      requestedFlatRole: undefined,
      grantPermissions: {
        recordsPermissions: {
          ...allObjectsPermissions,
          objects: objects.map((object) => ({
            objectUniversalIdentifier: object.objectUniversalIdentifier,
            canReadAllRecords: object.canReadAllRecords ?? undefined,
            canCreateAllRecords:
              object.canCreateAllRecords ??
              object.canUpdateAllRecords ??
              undefined,
            canUpdateAllRecords: object.canUpdateAllRecords ?? undefined,
            canSoftDeleteAllRecords:
              object.canSoftDeleteAllRecords ?? undefined,
            canDestroyAllRecords: object.canDestroyAllRecords ?? undefined,
          })),
        },
        permissionFlagUniversalIdentifiers: Object.values(PermissionFlagType)
          .filter(
            (permissionFlag) =>
              IS_PERMISSION_FLAG_KEPT_BY_LIMITED_OAUTH_CLIENT[permissionFlag],
          )
          .map((permissionFlag) => SystemPermissionFlag[permissionFlag]),
        canAccessAllInboxChannels: true,
        canAccessAllApplications: true,
      },
    });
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

  private isApprovalRequired({
    flatApplication,
    workspaceCustomFlatApplication,
  }: Pick<
    ApplicationGrantRole,
    'flatApplication' | 'workspaceCustomFlatApplication'
  >): boolean {
    return isApplicationGrantRoleApprovalRequired({
      flatApplication,
      workspaceCustomApplicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
    });
  }

  private isApprovalPending(
    grantRole: Pick<
      ApplicationGrantRole,
      'flatApplication' | 'workspaceCustomFlatApplication' | 'grantFlatRole'
    >,
  ): boolean {
    return (
      isDefined(grantRole.grantFlatRole) && this.isApprovalRequired(grantRole)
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
    requestedFlatRole: FlatRole | undefined;
    grantPermissions: RolePermissionGrants;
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

    const { flatApplicationMaps, flatRoleTargetMaps, flatRoleMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
        'flatRoleTargetMaps',
        'flatRoleMaps',
      ]);

    const flatApplication = findActiveFlatApplicationById(
      flatApplicationMaps,
      applicationId,
    );

    if (
      !isDefined(flatApplication) ||
      flatApplication.id === workspaceCustomFlatApplication.id
    ) {
      return undefined;
    }

    const grantFlatRoleTarget = findFlatRoleTargetFromForeignKey({
      flatRoleTargetMaps,
      targetMetadataForeignKey: 'targetApplicationId',
      targetId: flatApplication.id,
    });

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
    isRequestedRoleDeclaredWithLegacyProperties = false,
  }: {
    workspaceId: string;
    flatApplication: FlatApplication;
    requestedFlatRole: FlatRole;
    grantFlatRole: FlatRole | undefined;
    isRequestedRoleDeclaredWithLegacyProperties?: boolean;
  }): Promise<ApplicationGrantRolePermissionsComparison> {
    const {
      flatObjectMetadataMaps,
      flatRowLevelPermissionRuleMaps,
      ...rolePermissionFlatEntityMaps
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatObjectMetadataMaps',
      'flatObjectPermissionMaps',
      'flatRolePermissionFlagMaps',
      'flatRoleApplicationMaps',
      'flatRowLevelPermissionRuleMaps',
    ]);

    return {
      // TODO(@charlesBochet): drop with the legacy role properties, whose rules stand in for all-records access
      requestedPermissions: fromFlatRoleToRolePermissionGrants({
        flatRole: requestedFlatRole,
        ...rolePermissionFlatEntityMaps,
        ...(isRequestedRoleDeclaredWithLegacyProperties
          ? { flatRowLevelPermissionRuleMaps }
          : {}),
      }),
      grantPermissions: isDefined(grantFlatRole)
        ? fromFlatRoleToRolePermissionGrants({
            flatRole: grantFlatRole,
            ...rolePermissionFlatEntityMaps,
          })
        : {},
      ownObjectUniversalIdentifiers: new Set(
        flatObjectMetadataMaps.universalIdentifiersByApplicationId[
          flatApplication.id
        ] ?? [],
      ),
      ownApplicationUniversalIdentifier: flatApplication.universalIdentifier,
    };
  }
}
