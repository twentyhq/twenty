import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { findUserWorkspaceRoleIdsOrThrow } from 'src/engine/permissions/internal/principal/utils/find-user-workspace-role-ids-or-throw.util';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { type PermissionsAuthContext } from 'src/engine/permissions/principal/types/permissions-auth-context.type';
import { getPermissionsPrincipalsRoleIds } from 'src/engine/permissions/internal/principal/utils/get-permissions-principals-role-ids.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { fromFlatRolePermissionFlagToRolePermissionFlagDto } from 'src/engine/metadata-modules/role-permission-flag/utils/from-flat-role-permission-flag-to-role-permission-flag-dto.util';
import { fromFlatRoleToRoleDto } from 'src/engine/metadata-modules/role/utils/fromFlatRoleToRoleDto.util';
import { type RoleDTO } from 'src/engine/metadata-modules/role/dtos/role.dto';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class RolePermissionsService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly principalPermissionsReadService: PrincipalPermissionsReadService,
  ) {}

  // Empty for the system, which acts with no role
  async findRoleIds({
    authContext,
  }: {
    authContext: PermissionsAuthContext | undefined;
  }): Promise<string[]> {
    if (!isDefined(authContext)) {
      return [];
    }

    const principals =
      await this.principalPermissionsReadService.resolvePermissionsPrincipals({
        authContext,
      });

    return isDefined(principals)
      ? getPermissionsPrincipalsRoleIds(principals)
      : [];
  }

  async findUserWorkspaceRoleIdsOrThrow({
    workspaceId,
    userWorkspaceId,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
  }): Promise<string[]> {
    const { roleIdsByTarget } = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      ['roleIdsByTarget'],
    );

    return findUserWorkspaceRoleIdsOrThrow({
      userWorkspaceId,
      roleIdsByTarget,
    });
  }

  async findRolesByUserWorkspaceIds({
    userWorkspaceIds,
    workspaceId,
  }: {
    userWorkspaceIds: string[];
    workspaceId: string;
  }): Promise<Map<string, RoleDTO[]>> {
    const {
      flatRoleMaps,
      flatRoleTargetMaps,
      flatRolePermissionFlagMaps,
      flatPermissionFlagMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatRoleMaps',
      'flatRoleTargetMaps',
      'flatRolePermissionFlagMaps',
      'flatPermissionFlagMaps',
    ]);
    const rolesByUserWorkspaceId = new Map<string, RoleDTO[]>(
      userWorkspaceIds.map((userWorkspaceId) => [userWorkspaceId, []]),
    );

    for (const flatRoleTarget of Object.values(
      flatRoleTargetMaps.byUniversalIdentifier,
    )) {
      if (
        !isDefined(flatRoleTarget?.userWorkspaceId) ||
        flatRoleTarget.isSystemSideEffect
      ) {
        continue;
      }

      const flatRole = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: flatRoleTarget.roleId,
        flatEntityMaps: flatRoleMaps,
      });

      if (!isDefined(flatRole)) {
        continue;
      }

      rolesByUserWorkspaceId.get(flatRoleTarget.userWorkspaceId)?.push({
        ...fromFlatRoleToRoleDto(flatRole),
        permissionFlags: findManyFlatEntityByIdInFlatEntityMaps({
          flatEntityIds: flatRole.rolePermissionFlagIds,
          flatEntityMaps: flatRolePermissionFlagMaps,
        }).map((flatRolePermissionFlag) =>
          fromFlatRolePermissionFlagToRolePermissionFlagDto(
            flatRolePermissionFlag,
            flatPermissionFlagMaps,
          ),
        ),
      });
    }

    return rolesByUserWorkspaceId;
  }
}
