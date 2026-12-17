/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { buildTemporaryChannelWriteAccess } from 'src/engine/permissions/internal/channel-visibility/utils/build-temporary-channel-write-access.util';
import { type PermissionsMetadataMaps } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { getPermissionsPrincipalsRecordsPermissions } from 'src/engine/permissions/internal/role/utils/get-permissions-principals-records-permissions.util';
import { buildRlsWorkspaceMemberPredicates } from 'src/engine/permissions/internal/rls/utils/build-rls-workspace-member-predicates.util';
import { getPermissionsPrincipalsRoleIds } from 'src/engine/permissions/internal/principal/utils/get-permissions-principals-role-ids.util';
import { isPermissionMainPrincipalWorkspaceMember } from 'src/engine/permissions/internal/principal/utils/is-permission-main-principal-workspace-member.util';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type LoadedPrincipalsPermissions = {
  metadataMaps: PermissionsMetadataMaps;
  recordsPermissions: RoleRecordsPermissions;
};

@Injectable()
export class PermissionsMetadataMapsService {
  private readonly loadedPermissionsByPrincipals = new WeakMap<
    PermissionsPrincipalsWithRolesContext,
    Promise<LoadedPrincipalsPermissions>
  >();

  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async load({
    workspaceId,
    principals,
  }: {
    workspaceId: string;
    principals?: PermissionsPrincipalsWithRolesContext;
  }): Promise<PermissionsMetadataMaps> {
    const {
      flatObjectMetadataMaps,
      flatFieldMetadataMapsOrm,
      flatFieldMetadataOptionMaps,
      featureFlagsMap,
      rolesPermissions,
      flatRelatedRecordPathMaps,
      flatRoleMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatObjectMetadataMaps',
      'flatFieldMetadataMapsOrm',
      'flatFieldMetadataOptionMaps',
      'featureFlagsMap',
      'rolesPermissions',
      'flatRelatedRecordPathMaps',
      'flatRoleMaps',
    ]);

    const metadataMaps: PermissionsMetadataMaps = {
      flatObjectMetadataMaps,
      flatFieldMetadataMaps: flatFieldMetadataMapsOrm,
      flatFieldMetadataOptionMaps,
      featureFlagsMap,
      rolesPermissions,
      flatRelatedRecordPathMaps,
      // TODO(@charlesBochet): remove after 2026-12-27. Temporary channel write access for admins and API keys, only to unblock customers who reported broken links, merges and deletes
      temporaryChannelWriteAccess: buildTemporaryChannelWriteAccess({
        featureFlagsMap,
        flatRoleMaps,
        flatObjectMetadataMaps,
      }),
    };

    if (
      !isDefined(principals) ||
      !isPermissionMainPrincipalWorkspaceMember(principals.mainPrincipal)
    ) {
      return metadataMaps;
    }

    const { bound, relation } = buildRlsWorkspaceMemberPredicates(
      getPermissionsPrincipalsRoleIds(principals)
        .map((id) => rolesPermissions[id])
        .filter(isDefined),
    );

    if (!isNonEmptyArray(bound)) {
      return metadataMaps;
    }

    const { flatWorkspaceMemberMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkspaceMemberMaps',
      ]);
    const [workspaceMember, relationMaps] = await Promise.all([
      flatWorkspaceMemberMaps.records.get(
        principals.mainPrincipal.workspaceMemberId,
      ),
      isNonEmptyArray(relation)
        ? this.workspaceCacheService.getOrRecompute(workspaceId, [
            'rlsWorkspaceMemberRelationValueMaps',
          ])
        : undefined,
    ]);

    return { ...metadataMaps, workspaceMember, ...relationMaps };
  }

  async loadForPrincipals({
    principals,
  }: {
    principals: PermissionsPrincipalsWithRolesContext;
  }): Promise<PermissionsMetadataMaps> {
    const { metadataMaps } = await this.loadPermissionsForPrincipals({
      principals,
    });

    return metadataMaps;
  }

  async loadRecordsPermissionsForPrincipals({
    principals,
  }: {
    principals: PermissionsPrincipalsWithRolesContext;
  }): Promise<RoleRecordsPermissions> {
    const { recordsPermissions } = await this.loadPermissionsForPrincipals({
      principals,
    });

    return recordsPermissions;
  }

  loadPermissionsForPrincipals({
    principals,
  }: {
    principals: PermissionsPrincipalsWithRolesContext;
  }): Promise<LoadedPrincipalsPermissions> {
    const cachedPermissions =
      this.loadedPermissionsByPrincipals.get(principals);

    if (isDefined(cachedPermissions)) {
      return cachedPermissions;
    }

    const loadedPermissions = this.load({
      workspaceId: principals.workspaceId,
      principals,
    }).then((metadataMaps) => ({
      metadataMaps,
      recordsPermissions: getPermissionsPrincipalsRecordsPermissions({
        principals,
        metadataMaps,
      }),
    }));

    this.loadedPermissionsByPrincipals.set(principals, loadedPermissions);

    // A failed load must not fail every later question on these principals
    loadedPermissions.catch(() => {
      this.loadedPermissionsByPrincipals.delete(principals);
    });

    return loadedPermissions;
  }
}
