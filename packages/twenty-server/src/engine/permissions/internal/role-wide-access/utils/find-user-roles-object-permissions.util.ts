import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type FlatObjectPermission } from 'src/engine/metadata-modules/flat-object-permission/types/flat-object-permission.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';

export type RoleObjectPermission = {
  flatRole: FlatRole;
  objectMetadataUniversalIdentifier: string;
  objectPermission: FlatObjectPermission | undefined;
};

export const findUserRolesObjectPermissions = ({
  objectUniversalIdentifiers,
  flatRoleMaps,
  flatObjectPermissionMaps,
  flatObjectMetadataMaps,
}: {
  objectUniversalIdentifiers: string[];
  flatRoleMaps: FlatEntityMaps<FlatRole>;
  flatObjectPermissionMaps: FlatEntityMaps<FlatObjectPermission>;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
}): RoleObjectPermission[] => {
  const existingObjectUniversalIdentifiers = objectUniversalIdentifiers.filter(
    (universalIdentifier) =>
      isDefined(
        flatObjectMetadataMaps.byUniversalIdentifier[universalIdentifier],
      ),
  );

  return Object.values(flatRoleMaps.byUniversalIdentifier)
    .filter(isDefined)
    .filter(({ canBeAssignedToUsers }) => canBeAssignedToUsers)
    .flatMap((flatRole) => {
      const roleObjectPermissions =
        flatRole.objectPermissionUniversalIdentifiers
          .map(
            (universalIdentifier) =>
              flatObjectPermissionMaps.byUniversalIdentifier[
                universalIdentifier
              ],
          )
          .filter(isDefined);

      return existingObjectUniversalIdentifiers.map(
        (objectMetadataUniversalIdentifier) => ({
          flatRole,
          objectMetadataUniversalIdentifier,
          objectPermission: roleObjectPermissions.find(
            (roleObjectPermission) =>
              roleObjectPermission.objectMetadataUniversalIdentifier ===
              objectMetadataUniversalIdentifier,
          ),
        }),
      );
    });
};
