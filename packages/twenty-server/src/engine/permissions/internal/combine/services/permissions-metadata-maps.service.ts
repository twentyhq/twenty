/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { buildTemporaryChannelWriteAccess } from 'src/engine/permissions/channel-visibility/utils/build-temporary-channel-write-access.util';
import { type PermissionsMetadataMaps } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { getPermissionsPrincipalsRecordsPermissions } from 'src/engine/permissions/internal/role/utils/get-permissions-principals-records-permissions.util';
import { type WorkspaceCacheDataMap } from 'src/engine/workspace-cache/types/workspace-cache-key.type';
import { withRolesRowLevelRulesSummary } from 'src/engine/permissions/internal/rls/utils/with-roles-row-level-rules-summary.util';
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
  }: {
    workspaceId: string;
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

    const metadataMaps: PermissionsMetadataMaps = withRolesRowLevelRulesSummary(
      {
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
      },
    );
    const { rolesRowLevelRulesSummary } = metadataMaps;

    const [flatWorkspaceMemberMaps, rlsWorkspaceMemberRelationValueMaps] =
      await Promise.all([
        this.findCacheValueWhenPredicatesExist({
          workspaceId,
          hasPredicates: isNonEmptyArray(
            rolesRowLevelRulesSummary.workspaceMemberBoundPredicates,
          ),
          cacheKeyName: 'flatWorkspaceMemberMaps',
        }),
        this.findCacheValueWhenPredicatesExist({
          workspaceId,
          hasPredicates: isNonEmptyArray(
            rolesRowLevelRulesSummary.workspaceMemberRelationPredicates,
          ),
          cacheKeyName: 'rlsWorkspaceMemberRelationValueMaps',
        }),
      ]);

    return {
      ...metadataMaps,
      ...(isDefined(flatWorkspaceMemberMaps) && { flatWorkspaceMemberMaps }),
      ...(isDefined(rlsWorkspaceMemberRelationValueMaps) && {
        rlsWorkspaceMemberRelationValueMaps,
      }),
    };
  }

  private async findCacheValueWhenPredicatesExist<
    TCacheKeyName extends
      | 'flatWorkspaceMemberMaps'
      | 'rlsWorkspaceMemberRelationValueMaps',
  >({
    workspaceId,
    hasPredicates,
    cacheKeyName,
  }: {
    workspaceId: string;
    hasPredicates: boolean;
    cacheKeyName: TCacheKeyName;
  }): Promise<WorkspaceCacheDataMap[TCacheKeyName] | undefined> {
    if (!hasPredicates) {
      return undefined;
    }

    const cache = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      cacheKeyName,
    ]);

    return cache[cacheKeyName];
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

  private loadPermissionsForPrincipals({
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
