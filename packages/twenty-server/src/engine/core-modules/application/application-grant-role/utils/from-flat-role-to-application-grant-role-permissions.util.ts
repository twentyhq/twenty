import { isDefined } from 'twenty-shared/utils';

import { APPLICATION_GRANT_ROLE_SWITCHES } from 'src/engine/core-modules/application/application-grant-role/constants/application-grant-role-switches.constant';
import {
  type ApplicationGrantRoleObjectPermission,
  type ApplicationGrantRolePermissions,
} from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions.type';
import { OBJECT_PERMISSION_ACTIONS } from 'src/engine/core-modules/application/application-grant-role/constants/object-permission-actions.constant';
import { type FlatObjectPermission } from 'src/engine/metadata-modules/flat-object-permission/types/flat-object-permission.type';
import { type FlatRolePermissionFlag } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';

export const fromFlatRoleToApplicationGrantRolePermissions = ({
  flatRole,
  flatObjectPermissionMaps,
  flatRolePermissionFlagMaps,
}: {
  flatRole: Pick<
    FlatRole,
    | (typeof APPLICATION_GRANT_ROLE_SWITCHES)[number]
    | 'objectPermissionUniversalIdentifiers'
    | 'rolePermissionFlagUniversalIdentifiers'
  >;
  flatObjectPermissionMaps: UniversalFlatEntityMaps<FlatObjectPermission>;
  flatRolePermissionFlagMaps: UniversalFlatEntityMaps<FlatRolePermissionFlag>;
}): ApplicationGrantRolePermissions => ({
  switches: Object.fromEntries(
    APPLICATION_GRANT_ROLE_SWITCHES.map((roleSwitch) => [
      roleSwitch,
      flatRole[roleSwitch],
    ]),
  ) as ApplicationGrantRolePermissions['switches'],
  objectPermissionByObjectUniversalIdentifier: Object.fromEntries(
    flatRole.objectPermissionUniversalIdentifiers
      .map(
        (universalIdentifier) =>
          flatObjectPermissionMaps.byUniversalIdentifier[universalIdentifier],
      )
      .filter(isDefined)
      .map((flatObjectPermission) => [
        flatObjectPermission.objectMetadataUniversalIdentifier,
        Object.fromEntries(
          OBJECT_PERMISSION_ACTIONS.map((action) => [
            action,
            flatObjectPermission[action] ?? null,
          ]),
        ) as ApplicationGrantRoleObjectPermission,
      ]),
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
