import { isDefined } from 'twenty-shared/utils';

import { ROLE_PERMISSION_COLUMNS } from 'src/engine/core-modules/application/application-grant-role/constants/role-permission-columns.constant';
import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { type FlatObjectPermission } from 'src/engine/metadata-modules/flat-object-permission/types/flat-object-permission.type';
import { type FlatRoleApplication } from 'src/engine/metadata-modules/flat-role-application/types/flat-role-application.type';
import { fromFlatRoleApplicationToApplicationPermissionGrant } from 'src/engine/metadata-modules/flat-role-application/utils/from-flat-role-application-to-application-permission-grant.util';
import { type FlatRolePermissionFlag } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';

export const fromFlatRoleToGrantRolePermissions = ({
  flatRole,
  flatObjectPermissionMaps,
  flatRolePermissionFlagMaps,
  flatRoleApplicationMaps,
}: {
  flatRole: FlatRole;
  flatObjectPermissionMaps: UniversalFlatEntityMaps<FlatObjectPermission>;
  flatRolePermissionFlagMaps: UniversalFlatEntityMaps<FlatRolePermissionFlag>;
  flatRoleApplicationMaps: UniversalFlatEntityMaps<FlatRoleApplication>;
}): GrantRolePermissions => ({
  role: Object.fromEntries(
    ROLE_PERMISSION_COLUMNS.map((roleColumn) => [
      roleColumn,
      flatRole[roleColumn],
    ]),
  ) as GrantRolePermissions['role'],
  objectPermissions: flatRole.objectPermissionUniversalIdentifiers
    .map(
      (universalIdentifier) =>
        flatObjectPermissionMaps.byUniversalIdentifier[universalIdentifier],
    )
    .filter(isDefined),
  applicationPermissions: flatRole.roleApplicationUniversalIdentifiers
    .map(
      (universalIdentifier) =>
        flatRoleApplicationMaps.byUniversalIdentifier[universalIdentifier],
    )
    .filter(isDefined)
    .map((flatRoleApplication) =>
      fromFlatRoleApplicationToApplicationPermissionGrant({
        flatRoleApplication,
      }),
    ),
  permissionFlagUniversalIdentifiers:
    flatRole.rolePermissionFlagUniversalIdentifiers
      .map(
        (universalIdentifier) =>
          flatRolePermissionFlagMaps.byUniversalIdentifier[universalIdentifier]
            ?.permissionFlagUniversalIdentifier,
      )
      .filter(isDefined),
});
