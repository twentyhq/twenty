import { isDefined } from 'twenty-shared/utils';

import { type RolePermissionsManifest } from 'src/engine/core-modules/application/application-grant-role/types/role-permissions-manifest.type';
import { fromFlatObjectPermissionToObjectRecordsPermissionsManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-object-permission-to-object-records-permissions-manifest.util';
import { fromFlatRoleToLegacyCompliantRoleManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-role-to-legacy-compliant-role-manifest.util';
import { type FlatObjectPermission } from 'src/engine/metadata-modules/flat-object-permission/types/flat-object-permission.type';
import { type FlatRolePermissionFlag } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';

export const fromFlatRoleToRolePermissionsManifest = ({
  flatRole,
  flatObjectPermissionMaps,
  flatRolePermissionFlagMaps,
}: {
  flatRole: FlatRole;
  flatObjectPermissionMaps: UniversalFlatEntityMaps<FlatObjectPermission>;
  flatRolePermissionFlagMaps: UniversalFlatEntityMaps<FlatRolePermissionFlag>;
}): RolePermissionsManifest => {
  const {
    canUpdateAllSettings,
    canAccessAllTools,
    canAccessAllAgentChatChannels,
    permissionFlagUniversalIdentifiers,
    recordsPermissions = {},
  } = fromFlatRoleToLegacyCompliantRoleManifest({
    flatRole,
    children: {
      objectsRecordsPermissions: flatRole.objectPermissionUniversalIdentifiers
        .map(
          (universalIdentifier) =>
            flatObjectPermissionMaps.byUniversalIdentifier[universalIdentifier],
        )
        .filter(isDefined)
        .map((flatObjectPermission) =>
          fromFlatObjectPermissionToObjectRecordsPermissionsManifest({
            flatObjectPermission,
          }),
        ),
      permissionFlagUniversalIdentifiers:
        flatRole.rolePermissionFlagUniversalIdentifiers
          .map(
            (universalIdentifier) =>
              flatRolePermissionFlagMaps.byUniversalIdentifier[
                universalIdentifier
              ]?.permissionFlagUniversalIdentifier,
          )
          .filter(isDefined),
    },
  });

  return {
    canUpdateAllSettings,
    canAccessAllTools,
    canAccessAllAgentChatChannels,
    permissionFlagUniversalIdentifiers,
    recordsPermissions,
  };
};
