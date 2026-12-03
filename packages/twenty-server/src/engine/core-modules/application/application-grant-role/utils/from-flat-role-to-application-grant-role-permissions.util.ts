import { isDefined } from 'twenty-shared/utils';

import { type ApplicationGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions.type';
import { type FlatObjectPermission } from 'src/engine/metadata-modules/flat-object-permission/types/flat-object-permission.type';
import { type FlatRolePermissionFlag } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';

export const fromFlatRoleToApplicationGrantRolePermissions = ({
  flatRole,
  flatObjectPermissionMaps,
  flatRolePermissionFlagMaps,
}: {
  flatRole: FlatRole;
  flatObjectPermissionMaps: UniversalFlatEntityMaps<FlatObjectPermission>;
  flatRolePermissionFlagMaps: UniversalFlatEntityMaps<FlatRolePermissionFlag>;
}): ApplicationGrantRolePermissions => ({
  canUpdateAllSettings: flatRole.canUpdateAllSettings,
  canAccessAllTools: flatRole.canAccessAllTools,
  canAccessAllAgentChatChannels: flatRole.canAccessAllAgentChatChannels,
  recordsPermissions: {
    canReadAllRecords: flatRole.canReadAllObjectRecords,
    canCreateAllRecords: flatRole.canCreateAllObjectRecords,
    canUpdateAllRecords: flatRole.canUpdateAllObjectRecords,
    canSoftDeleteAllRecords: flatRole.canSoftDeleteAllObjectRecords,
    canDestroyAllRecords: flatRole.canDestroyAllObjectRecords,
    objects: flatRole.objectPermissionUniversalIdentifiers
      .map(
        (universalIdentifier) =>
          flatObjectPermissionMaps.byUniversalIdentifier[universalIdentifier],
      )
      .filter(isDefined)
      .map((flatObjectPermission) => ({
        objectUniversalIdentifier:
          flatObjectPermission.objectMetadataUniversalIdentifier,
        canReadAllRecords:
          flatObjectPermission.canReadObjectRecords ?? undefined,
        canCreateAllRecords:
          flatObjectPermission.canCreateObjectRecords ?? undefined,
        canUpdateAllRecords:
          flatObjectPermission.canUpdateObjectRecords ?? undefined,
        canSoftDeleteAllRecords:
          flatObjectPermission.canSoftDeleteObjectRecords ?? undefined,
        canDestroyAllRecords:
          flatObjectPermission.canDestroyObjectRecords ?? undefined,
      })),
  },
  permissionFlagUniversalIdentifiers:
    flatRole.rolePermissionFlagUniversalIdentifiers
      .map(
        (universalIdentifier) =>
          flatRolePermissionFlagMaps.byUniversalIdentifier[universalIdentifier]
            ?.permissionFlagUniversalIdentifier,
      )
      .filter(isDefined),
});
