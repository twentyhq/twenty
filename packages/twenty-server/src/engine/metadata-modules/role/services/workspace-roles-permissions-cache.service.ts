import { Injectable } from '@nestjs/common';

import { isTwentyPermissionFlagGrantedByRoleAccess } from 'twenty-shared/application';

import { WorkspaceCacheProvider } from 'src/engine/workspace-cache/interfaces/workspace-cache-provider.service';

import { ROLES_PERMISSIONS_ROWS_REQUIREMENT } from 'src/engine/metadata-modules/role/constants/roles-permissions-rows-requirement.constant';
import { buildResolveMorphRelationPermissionFieldIds } from 'src/engine/metadata-modules/role/utils/build-resolve-morph-relation-permission-field-ids.util';
import { computeRoleRecordsPermissions } from 'src/engine/permissions/role/utils/compute-role-records-permissions.util';
import { getRolePermissionFlagUniversalIdentifiers } from 'src/engine/metadata-modules/role/utils/get-role-permission-flag-universal-identifiers.util';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';
import { isPrincipalBaseAccessRole } from 'src/engine/permissions/principal-base-access-role/utils/is-principal-base-access-role.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';

@Injectable()
@WorkspaceCache('rolesPermissions', { packingPonderation: 2 })
export class WorkspaceRolesPermissionsCacheService extends WorkspaceCacheProvider<
  Record<string, RoleRecordsPermissions>
> {
  override readonly rowsRequirement = ROLES_PERMISSIONS_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof ROLES_PERMISSIONS_ROWS_REQUIREMENT
  >): Record<string, RoleRecordsPermissions> {
    const {
      role: roles,
      objectPermission: objectPermissions,
      rolePermissionFlag: rolePermissionFlags,
      permissionFlag: permissionFlags,
      fieldPermission: fieldPermissions,
      rowLevelPermissionPredicate: rowLevelPermissionPredicates,
      rowLevelPermissionPredicateGroup: rowLevelPermissionPredicateGroups,
      rowLevelPermissionRule: rowLevelPermissionRules,
      objectMetadata: workspaceObjectMetadataCollection,
      fieldMetadata: morphRelationFieldMetadatas,
    } = rows;

    const resolveMorphRelationPermissionFieldIds =
      buildResolveMorphRelationPermissionFieldIds(morphRelationFieldMetadatas);

    const permissionFlagById = new Map(
      permissionFlags.map((permissionFlag) => [
        permissionFlag.id,
        permissionFlag,
      ]),
    );

    const permissionsByRoleId: Record<string, RoleRecordsPermissions> = {};

    for (const role of roles) {
      const permissionFlagUniversalIdentifiers =
        getRolePermissionFlagUniversalIdentifiers({
          rolePermissionFlags: rolePermissionFlags.byRoleId.get(role.id) ?? [],
          permissionFlagById,
        });

      permissionsByRoleId[role.id] = computeRoleRecordsPermissions({
        roleDefinition: {
          canCreateAllObjectRecords: role.canCreateAllObjectRecords,
          canReadAllObjectRecords: role.canReadAllObjectRecords,
          canUpdateAllObjectRecords: role.canUpdateAllObjectRecords,
          canSoftDeleteAllObjectRecords: role.canSoftDeleteAllObjectRecords,
          canDestroyAllObjectRecords: role.canDestroyAllObjectRecords,
          isPermissionFlagGranted: (permissionFlag) =>
            isTwentyPermissionFlagGrantedByRoleAccess({
              roleAccess: {
                canUpdateAllSettings: role.canUpdateAllSettings,
                canAccessAllTools: role.canAccessAllTools,
                permissionFlagUniversalIdentifiers,
              },
              permissionFlag,
            }),
          isPrincipalBaseAccessRole: isPrincipalBaseAccessRole(role),
          objectPermissions: objectPermissions.byRoleId.get(role.id) ?? [],
          fieldPermissions: fieldPermissions.byRoleId.get(role.id) ?? [],
          rowLevelPermissionPredicates:
            rowLevelPermissionPredicates.byRoleId.get(role.id) ?? [],
          rowLevelPermissionPredicateGroups:
            rowLevelPermissionPredicateGroups.byRoleId.get(role.id) ?? [],
          rowLevelPermissionRules:
            rowLevelPermissionRules.byRoleId.get(role.id) ?? [],
        },
        objectMetadataCollection: workspaceObjectMetadataCollection,
        resolveMorphRelationPermissionFieldIds,
      });
    }

    return permissionsByRoleId;
  }
}
