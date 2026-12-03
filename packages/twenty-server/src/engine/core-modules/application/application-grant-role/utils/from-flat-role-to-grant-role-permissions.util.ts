import { isDefined } from 'twenty-shared/utils';

import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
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
  role: flatRole,
  objectPermissions: flatRole.objectPermissionUniversalIdentifiers
    .map(
      (universalIdentifier) =>
        flatObjectPermissionMaps.byUniversalIdentifier[universalIdentifier],
    )
    .filter(isDefined),
  permissionFlagUniversalIdentifiers:
    flatRole.rolePermissionFlagUniversalIdentifiers
      .map(
        (universalIdentifier) =>
          flatRolePermissionFlagMaps.byUniversalIdentifier[universalIdentifier]
            ?.permissionFlagUniversalIdentifier,
      )
      .filter(isDefined),
});
