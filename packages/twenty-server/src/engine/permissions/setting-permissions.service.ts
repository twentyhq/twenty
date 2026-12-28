import { Injectable } from '@nestjs/common';
import {
  isPermissionFlagGrantedByRoleAccess,
  isTwentyPermissionFlagGrantedByRoleAccess,
  type TwentyPermissionFlag,
} from 'twenty-shared/application';
import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { NO_ROLE_RECORDS_PERMISSIONS } from 'src/engine/permissions/internal/constants/no-role-records-permissions.constant';
import { computePrincipalsRecordsPermissions } from 'src/engine/permissions/internal/role/utils/compute-principals-records-permissions.util';
import { buildTemporaryChannelWriteAccess } from 'src/engine/permissions/internal/channel-visibility/utils/build-temporary-channel-write-access.util';
import { findActiveFlatApplicationById } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-id.util';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { type UserWorkspacePermissions } from 'src/engine/permissions/internal/types/user-workspace-permissions.type';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { findUserWorkspaceRoleIdsOrThrow } from 'src/engine/permissions/internal/principal/utils/find-user-workspace-role-ids-or-throw.util';
import { buildRolePermissionsPrincipals } from 'src/engine/permissions/internal/principal/utils/build-role-permissions-principals.util';
import { MISSING_ROLE_ACCESS } from 'src/engine/permissions/role/constants/missing-role-access.constant';
import { isGrantedToCaller } from 'src/engine/permissions/role/utils/is-granted-to-caller.util';
import { isWithinCallerLimits } from 'src/engine/permissions/role/utils/is-within-caller-limits.util';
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
      roleIdsByTarget,
      flatRoleMaps,
      rolesAccess,
      rolesPermissions,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      featureFlagsMap,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'roleIdsByTarget',
      'flatRoleMaps',
      'rolesAccess',
      'rolesPermissions',
      'flatObjectMetadataMaps',
      'flatFieldMetadataMaps',
      'featureFlagsMap',
    ]);

    const roleIds = findUserWorkspaceRoleIdsOrThrow({
      userWorkspaceId,
      roleIdsByTarget,
    });

    const permissionFlags = Object.fromEntries(
      Object.values(PermissionFlagType).map((permissionFlag) => [
        permissionFlag,
        roleIds.some((roleId) =>
          isTwentyPermissionFlagGrantedByRoleAccess({
            roleAccess: rolesAccess[roleId] ?? MISSING_ROLE_ACCESS,
            permissionFlag,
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
    permissionFlag: TwentyPermissionFlag;
  }): Promise<boolean> {
    return (
      isDefined(authContext) &&
      isGrantedToCaller({
        callerRoleAccesses:
          await this.principalPermissionsReadService.resolveCallerRoleAccesses({
            authContext,
          }),
        isGrantedByRoleAccess: (roleAccess) =>
          isTwentyPermissionFlagGrantedByRoleAccess({
            roleAccess,
            permissionFlag,
          }),
      })
    );
  }

  // Ignores what the caller's own role holds, for what they may do without it
  public async isPermissionFlagWithinLimits({
    authContext,
    permissionFlag,
  }: {
    authContext: WorkspaceAuthContext | undefined;
    permissionFlag: TwentyPermissionFlag;
  }): Promise<boolean> {
    return (
      isDefined(authContext) &&
      isWithinCallerLimits({
        callerRoleAccesses:
          await this.principalPermissionsReadService.resolveCallerRoleAccesses({
            authContext,
          }),
        isGrantedByRoleAccess: (roleAccess) =>
          isTwentyPermissionFlagGrantedByRoleAccess({
            roleAccess,
            permissionFlag,
          }),
      })
    );
  }

  // flags declared by applications as well as Twenty's; a flag the workspace lacks is never granted
  public async findPermissionFlagUniversalIdentifiersNotGranted({
    authContext,
    permissionFlagUniversalIdentifiers,
  }: {
    authContext: WorkspaceAuthContext;
    permissionFlagUniversalIdentifiers: string[];
  }): Promise<string[]> {
    if (permissionFlagUniversalIdentifiers.length === 0) {
      return [];
    }

    const { flatPermissionFlagMaps } =
      await this.workspaceCacheService.getOrRecompute(
        authContext.workspace.id,
        ['flatPermissionFlagMaps'],
      );
    const callerRoleAccesses =
      await this.principalPermissionsReadService.resolveCallerRoleAccesses({
        authContext,
      });

    return permissionFlagUniversalIdentifiers.filter((universalIdentifier) => {
      const permissionFlag = findFlatEntityByUniversalIdentifier({
        flatEntityMaps: flatPermissionFlagMaps,
        universalIdentifier,
      });

      return (
        !isDefined(permissionFlag) ||
        !isGrantedToCaller({
          callerRoleAccesses,
          isGrantedByRoleAccess: (roleAccess) =>
            isPermissionFlagGrantedByRoleAccess({ roleAccess, permissionFlag }),
        })
      );
    });
  }

  public async userWorkspaceHasPermissionFlag({
    workspaceId,
    userWorkspaceId,
    permissionFlag,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
    permissionFlag: TwentyPermissionFlag;
  }): Promise<boolean> {
    const { roleIdsByTarget, rolesAccess } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'roleIdsByTarget',
        'rolesAccess',
      ]);

    return (roleIdsByTarget.userWorkspaceId[userWorkspaceId] ?? []).some(
      (roleId) =>
        isTwentyPermissionFlagGrantedByRoleAccess({
          roleAccess: rolesAccess[roleId] ?? MISSING_ROLE_ACCESS,
          permissionFlag,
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
    permissionFlag: TwentyPermissionFlag;
  }): Promise<boolean> {
    const { flatApplicationMaps, rolesAccess } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
        'rolesAccess',
      ]);
    const application = findActiveFlatApplicationById(
      flatApplicationMaps,
      applicationId,
    );

    if (!isDefined(application)) {
      return false;
    }

    const grantRoleId =
      await this.applicationGrantRoleLookupService.findGrantRoleId({
        workspaceId,
        flatApplication: application,
      });

    return (
      isDefined(grantRoleId) &&
      isTwentyPermissionFlagGrantedByRoleAccess({
        roleAccess: rolesAccess[grantRoleId] ?? MISSING_ROLE_ACCESS,
        permissionFlag,
      })
    );
  }
}
