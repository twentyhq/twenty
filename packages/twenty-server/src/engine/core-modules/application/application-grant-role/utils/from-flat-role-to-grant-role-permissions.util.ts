import { isDefined } from 'twenty-shared/utils';

import { RECORDS_PERMISSIONS } from 'src/engine/core-modules/application/application-grant-role/constants/records-permissions.constant';
import { ROLE_COLUMN_BY_RECORDS_PERMISSION } from 'src/engine/core-modules/application/application-grant-role/constants/role-column-by-records-permission.constant';
import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { fromObjectPermissionColumnsToRecordsPermissions } from 'src/engine/core-modules/application/application-grant-role/utils/from-object-permission-columns-to-records-permissions.util';
import { type FlatObjectPermission } from 'src/engine/metadata-modules/flat-object-permission/types/flat-object-permission.type';
import { type FlatRolePermissionFlag } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';

export const fromFlatRoleToGrantRolePermissions = ({
  flatRole,
  flatObjectPermissionMaps,
  flatRolePermissionFlagMaps,
}: {
  flatRole: FlatRole;
  flatObjectPermissionMaps: UniversalFlatEntityMaps<FlatObjectPermission>;
  flatRolePermissionFlagMaps: UniversalFlatEntityMaps<FlatRolePermissionFlag>;
}): GrantRolePermissions => ({
  recordsPermissions: {
    ...(Object.fromEntries(
      RECORDS_PERMISSIONS.map((recordsPermission) => [
        recordsPermission,
        flatRole[ROLE_COLUMN_BY_RECORDS_PERMISSION[recordsPermission]],
      ]),
    ) as Omit<GrantRolePermissions['recordsPermissions'], 'objects'>),
    objects: flatRole.objectPermissionUniversalIdentifiers
      .map(
        (universalIdentifier) =>
          flatObjectPermissionMaps.byUniversalIdentifier[universalIdentifier],
      )
      .filter(isDefined)
      .map((flatObjectPermission) => ({
        objectUniversalIdentifier:
          flatObjectPermission.objectMetadataUniversalIdentifier,
        ...fromObjectPermissionColumnsToRecordsPermissions(
          flatObjectPermission,
        ),
      })),
  },
  canUpdateAllSettings: flatRole.canUpdateAllSettings,
  canAccessAllTools: flatRole.canAccessAllTools,
  canAccessAllAgentChatChannels: flatRole.canAccessAllAgentChatChannels,
  permissionFlagUniversalIdentifiers:
    flatRole.rolePermissionFlagUniversalIdentifiers
      .map(
        (universalIdentifier) =>
          flatRolePermissionFlagMaps.byUniversalIdentifier[universalIdentifier]
            ?.permissionFlagUniversalIdentifier,
      )
      .filter(isDefined),
});
