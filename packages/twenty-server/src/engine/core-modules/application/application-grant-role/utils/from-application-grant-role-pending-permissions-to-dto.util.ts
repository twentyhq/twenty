import { isDefined } from 'twenty-shared/utils';

import { APPLICATION_GRANT_ROLE_SWITCHES } from 'src/engine/core-modules/application/application-grant-role/constants/application-grant-role-switches.constant';
import { OBJECT_PERMISSION_ACTIONS } from 'src/engine/core-modules/application/application-grant-role/constants/object-permission-actions.constant';
import { type ApplicationPendingPermissionsDTO } from 'src/engine/core-modules/application/application-grant-role/dtos/application-pending-permissions.dto';
import { type ApplicationGrantRolePendingPermissions } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';

export const fromApplicationGrantRolePendingPermissionsToDto = ({
  pendingPermissions,
  flatObjectMetadataMaps,
}: {
  pendingPermissions: ApplicationGrantRolePendingPermissions;
  flatObjectMetadataMaps: UniversalFlatEntityMaps<FlatObjectMetadata>;
}): ApplicationPendingPermissionsDTO => ({
  ...(Object.fromEntries(
    APPLICATION_GRANT_ROLE_SWITCHES.map((roleSwitch) => [
      roleSwitch,
      pendingPermissions.switches.includes(roleSwitch),
    ]),
  ) as Record<(typeof APPLICATION_GRANT_ROLE_SWITCHES)[number], boolean>),
  objectPermissions: pendingPermissions.objectPermissions.flatMap(
    ({ objectUniversalIdentifier, actions }) => {
      const flatObjectMetadata =
        flatObjectMetadataMaps.byUniversalIdentifier[objectUniversalIdentifier];

      if (!isDefined(flatObjectMetadata)) {
        return [];
      }

      return [
        {
          objectMetadataId: flatObjectMetadata.id,
          objectUniversalIdentifier,
          ...(Object.fromEntries(
            OBJECT_PERMISSION_ACTIONS.map((action) => [
              action,
              actions.includes(action),
            ]),
          ) as Record<(typeof OBJECT_PERMISSION_ACTIONS)[number], boolean>),
        },
      ];
    },
  ),
  permissionFlagUniversalIdentifiers:
    pendingPermissions.permissionFlagUniversalIdentifiers,
});
