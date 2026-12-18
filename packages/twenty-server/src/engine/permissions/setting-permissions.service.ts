import { Injectable } from '@nestjs/common';
import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { NO_ROLE_RECORDS_PERMISSIONS } from 'src/engine/permissions/internal/constants/no-role-records-permissions.constant';
import { computePrincipalsRecordsPermissions } from 'src/engine/permissions/internal/role/utils/compute-principals-records-permissions.util';
import { buildTemporaryChannelWriteAccess } from 'src/engine/permissions/internal/channel-visibility/utils/build-temporary-channel-write-access.util';
import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatRoleApplicationMaps } from 'src/engine/metadata-modules/flat-role-application/types/flat-role-application-maps.type';
import { type FlatRolePermissionFlagMaps } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag-maps.type';
import { type FlatRoleMaps } from 'src/engine/metadata-modules/flat-role/types/flat-role-maps.type';
import { isPermissionFlagGrantedToFlatRole } from 'src/engine/metadata-modules/flat-role/utils/is-permission-flag-granted-to-flat-role.util';
import { type UserWorkspacePermissions } from 'src/engine/permissions/internal/types/user-workspace-permissions.type';
import { isSystemAuthContext } from 'src/engine/core-modules/auth/guards/is-system-auth-context.guard';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { getPermissionsPrincipalsLimitingRoleIds } from 'src/engine/permissions/principal/utils/get-permissions-principals-limiting-role-ids.util';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { findUserWorkspaceRoleIdsOrThrow } from 'src/engine/permissions/internal/principal/utils/find-user-workspace-role-ids-or-throw.util';
import { buildRolePermissionsPrincipals } from 'src/engine/permissions/internal/principal/utils/build-role-permissions-principals.util';
import { type PermissionFlagReference } from 'src/engine/permissions/role/types/permission-flag-reference.type';
import { isPermissionFlagGrantedByGrants } from 'src/engine/permissions/role/utils/is-permission-flag-granted-by-grants.util';
import { toSystemPermissionFlagReference } from 'src/engine/permissions/role/utils/to-system-permission-flag-reference.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { ApplicationGrantRoleLookupService } from 'src/engine/core-modules/application/application-grant-role-lookup/services/application-grant-role-lookup.service';

@Injectable()
export class SettingPermissionsService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly principalPermissionsReadService: PrincipalPermissionsReadService,
    private readonly applicationGrantRoleLookupService: ApplicationGrantRoleLookupService,
  ) {}

  public async getUserWorkspacePermissions({
    userWorkspaceId,
    workspaceId,
  }: {
    userWorkspaceId: string;
    workspaceId: string;
  }): Promise<UserWorkspacePermissions> {
    const {
      userWorkspaceRoleMap,
      flatRoleMaps,
      flatRolePermissionFlagMaps,
      flatRoleApplicationMaps,
      rolesPermissions,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      featureFlagsMap,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'userWorkspaceRoleMap',
      'flatRoleMaps',
      'flatRolePermissionFlagMaps',
      'flatRoleApplicationMaps',
      'rolesPermissions',
      'flatObjectMetadataMaps',
      'flatFieldMetadataMaps',
      'featureFlagsMap',
    ]);

    const roleIds = findUserWorkspaceRoleIdsOrThrow({
      userWorkspaceId,
      userWorkspaceRoleMap,
    });

    const permissionFlags = Object.fromEntries(
      Object.values(PermissionFlagType).map((permissionFlag) => [
        permissionFlag,
        roleIds.some((roleId) =>
          this.isPermissionFlagGrantedToRole({
            roleId,
            permissionFlag: toSystemPermissionFlagReference(permissionFlag),
            flatRoleMaps,
            flatRolePermissionFlagMaps,
            flatRoleApplicationMaps,
          }),
        ),
      ]),
    ) as Record<PermissionFlagType, boolean>;

    return {
      permissionFlags,
      recordsPermissions: computePrincipalsRecordsPermissions({
        principals: buildRolePermissionsPrincipals({
          workspaceId,
          roleIds,
        }),
        rolesPermissions,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
        // TODO(@charlesBochet): remove after 2026-12-27. Temporary channel write access for admins and API keys, only to unblock customers who reported broken links, merges and deletes
        temporaryChannelWriteAccess: buildTemporaryChannelWriteAccess({
          featureFlagsMap,
          flatRoleMaps,
          flatObjectMetadataMaps,
        }),
      }),
    };
  }

  public getDefaultUserWorkspacePermissions = (): UserWorkspacePermissions => ({
    permissionFlags: Object.fromEntries(
      Object.values(PermissionFlagType).map((permissionFlag) => [
        permissionFlag,
        false,
      ]),
    ) as Record<PermissionFlagType, boolean>,
    recordsPermissions: NO_ROLE_RECORDS_PERMISSIONS,
  });

  public async hasPermissionFlag({
    authContext,
    permissionFlag,
  }: {
    authContext: WorkspaceAuthContext | undefined;
    permissionFlag: PermissionFlagType;
  }): Promise<boolean> {
    if (!isDefined(authContext)) {
      return false;
    }

    const notGrantedPermissionFlags = await this.findPermissionFlagsNotGranted({
      authContext,
      permissionFlags: [toSystemPermissionFlagReference(permissionFlag)],
    });

    return notGrantedPermissionFlags.length === 0;
  }

  // flags declared by applications as well as system ones; a flag the workspace lacks is never granted
  public async findPermissionFlagUniversalIdentifiersNotGranted({
    authContext,
    permissionFlagUniversalIdentifiers,
  }: {
    authContext: WorkspaceAuthContext | undefined;
    permissionFlagUniversalIdentifiers: string[];
  }): Promise<string[]> {
    if (
      !isDefined(authContext) ||
      permissionFlagUniversalIdentifiers.length === 0
    ) {
      return permissionFlagUniversalIdentifiers;
    }

    const { flatPermissionFlagMaps } =
      await this.workspaceCacheService.getOrRecompute(
        authContext.workspace.id,
        ['flatPermissionFlagMaps'],
      );

    const permissionFlags = permissionFlagUniversalIdentifiers
      .map(
        (universalIdentifier) =>
          flatPermissionFlagMaps.byUniversalIdentifier[universalIdentifier],
      )
      .filter(isDefined)
      .map(
        ({
          universalIdentifier,
          permissionType,
          applicationUniversalIdentifier,
        }) => ({
          universalIdentifier,
          permissionType,
          applicationUniversalIdentifier,
        }),
      );

    const grantablePermissionFlagUniversalIdentifiers = new Set(
      permissionFlags.map(({ universalIdentifier }) => universalIdentifier),
    );

    const notGrantedPermissionFlags = await this.findPermissionFlagsNotGranted({
      authContext,
      permissionFlags,
    });

    return [
      ...permissionFlagUniversalIdentifiers.filter(
        (universalIdentifier) =>
          !grantablePermissionFlagUniversalIdentifiers.has(universalIdentifier),
      ),
      ...notGrantedPermissionFlags.map(
        ({ universalIdentifier }) => universalIdentifier,
      ),
    ];
  }

  private async findPermissionFlagsNotGranted({
    authContext,
    permissionFlags,
  }: {
    authContext: WorkspaceAuthContext;
    permissionFlags: PermissionFlagReference[];
  }): Promise<PermissionFlagReference[]> {
    if (isSystemAuthContext(authContext)) {
      return [];
    }

    const principals =
      await this.principalPermissionsReadService.resolvePermissionsPrincipals({
        authContext,
      });

    if (!isDefined(principals)) {
      return permissionFlags;
    }

    const {
      flatRoleMaps,
      flatRolePermissionFlagMaps,
      flatRoleApplicationMaps,
    } = await this.workspaceCacheService.getOrRecompute(
      principals.workspaceId,
      ['flatRoleMaps', 'flatRolePermissionFlagMaps', 'flatRoleApplicationMaps'],
    );

    const { runtimeLimitingRole } = principals;
    const limitingRoleIds = getPermissionsPrincipalsLimitingRoleIds(principals);

    return permissionFlags.filter((permissionFlag) => {
      const isPermissionFlagGrantedToRole = (roleId: string) =>
        this.isPermissionFlagGrantedToRole({
          roleId,
          permissionFlag,
          flatRoleMaps,
          flatRolePermissionFlagMaps,
          flatRoleApplicationMaps,
        });

      const isGranted =
        (!isDefined(runtimeLimitingRole) ||
          isPermissionFlagGrantedByGrants({
            permissionFlagGrants: runtimeLimitingRole.permissionFlagGrants,
            applicationGrants: runtimeLimitingRole.applicationGrants,
            permissionFlag,
          })) &&
        principals.mainPrincipal.roleIds.some(isPermissionFlagGrantedToRole) &&
        limitingRoleIds.every(isPermissionFlagGrantedToRole);

      return !isGranted;
    });
  }

  public async userWorkspaceHasPermissionFlag({
    workspaceId,
    userWorkspaceId,
    permissionFlag,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
    permissionFlag: PermissionFlagType;
  }): Promise<boolean> {
    const {
      userWorkspaceRoleMap,
      flatRoleMaps,
      flatRolePermissionFlagMaps,
      flatRoleApplicationMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'userWorkspaceRoleMap',
      'flatRoleMaps',
      'flatRolePermissionFlagMaps',
      'flatRoleApplicationMaps',
    ]);

    return (userWorkspaceRoleMap[userWorkspaceId] ?? []).some((roleId) =>
      this.isPermissionFlagGrantedToRole({
        roleId,
        permissionFlag: toSystemPermissionFlagReference(permissionFlag),
        flatRoleMaps,
        flatRolePermissionFlagMaps,
        flatRoleApplicationMaps,
      }),
    );
  }

  public async applicationHasPermissionFlag({
    workspaceId,
    applicationId,
    permissionFlag,
  }: {
    workspaceId: string;
    applicationId: string;
    permissionFlag: PermissionFlagType;
  }): Promise<boolean> {
    const {
      flatApplicationMaps,
      flatRoleMaps,
      flatRolePermissionFlagMaps,
      flatRoleApplicationMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatApplicationMaps',
      'flatRoleMaps',
      'flatRolePermissionFlagMaps',
      'flatRoleApplicationMaps',
    ]);
    const application = this.findActiveApplication({
      applicationId,
      flatApplicationMaps,
    });
    const grantRoleId = isDefined(application)
      ? await this.applicationGrantRoleLookupService.findGrantRoleId({
          workspaceId,
          flatApplication: application,
        })
      : undefined;

    return this.isPermissionFlagGrantedToRole({
      roleId: grantRoleId,
      permissionFlag: toSystemPermissionFlagReference(permissionFlag),
      flatRoleMaps,
      flatRolePermissionFlagMaps,
      flatRoleApplicationMaps,
    });
  }

  // Like the ORM, a role missing from the cache grants nothing
  private isPermissionFlagGrantedToRole({
    roleId,
    permissionFlag,
    flatRoleMaps,
    flatRolePermissionFlagMaps,
    flatRoleApplicationMaps,
  }: {
    roleId: string | undefined;
    permissionFlag: PermissionFlagReference;
    flatRoleMaps: FlatRoleMaps;
    flatRolePermissionFlagMaps: FlatRolePermissionFlagMaps;
    flatRoleApplicationMaps: FlatRoleApplicationMaps;
  }): boolean {
    const flatRole = isDefined(roleId)
      ? findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: roleId,
          flatEntityMaps: flatRoleMaps,
        })
      : undefined;

    return (
      isDefined(flatRole) &&
      isPermissionFlagGrantedToFlatRole({
        flatRole,
        permissionFlag,
        flatRolePermissionFlagMaps,
        flatRoleApplicationMaps,
      })
    );
  }

  // The application cache also holds soft-deleted applications
  private findActiveApplication({
    applicationId,
    flatApplicationMaps,
  }: {
    applicationId: string;
    flatApplicationMaps: FlatApplicationCacheMaps;
  }): FlatApplication | undefined {
    const application = flatApplicationMaps.byId[applicationId];

    return isDefined(application) && !isDefined(application.deletedAt)
      ? application
      : undefined;
  }
}
