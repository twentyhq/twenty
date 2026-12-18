/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type PermissionsObjectAccessRequest } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { getPermissionsPrincipalsRoleIds } from 'src/engine/permissions/internal/principal/utils/get-permissions-principals-role-ids.util';
import { omitPermissionsUnableToReadField } from 'src/engine/permissions/internal/related-record-path/utils/omit-permissions-unable-to-read-field.util';
import { getPermissionsPrincipalsRecordsPermissions } from 'src/engine/permissions/internal/role/utils/get-permissions-principals-records-permissions.util';

type NarrowedPermissions = Pick<
  PermissionsObjectAccessRequest,
  'metadataMaps' | 'computedRecordPermissions'
>;

export const narrowPrincipalsPermissionsToFieldReaders = ({
  principals,
  metadataMaps,
  computedRecordPermissions,
  objectMetadataId,
  fieldMetadataId,
}: Pick<PermissionsObjectAccessRequest, 'principals'> &
  NarrowedPermissions & {
    objectMetadataId: string;
    fieldMetadataId: string;
  }): NarrowedPermissions => {
  const roleIds = getPermissionsPrincipalsRoleIds(principals);
  const narrowedMetadataMaps = omitPermissionsUnableToReadField({
    metadataMaps,
    roleIds,
    objectMetadataId,
    fieldMetadataId,
  });
  // Roles combine object by object: only the narrowed object needs recomputing
  const narrowedObjectRecordsPermissions =
    getPermissionsPrincipalsRecordsPermissions({
      principals,
      metadataMaps: {
        ...narrowedMetadataMaps,
        rolesPermissions: Object.fromEntries(
          roleIds.flatMap((roleId) => {
            const roleRecordsPermissions =
              narrowedMetadataMaps.rolesPermissions[roleId];
            const objectRecordsPermissions =
              roleRecordsPermissions?.objects[objectMetadataId];

            return isDefined(roleRecordsPermissions)
              ? [
                  [
                    roleId,
                    {
                      ...roleRecordsPermissions,
                      objects: isDefined(objectRecordsPermissions)
                        ? { [objectMetadataId]: objectRecordsPermissions }
                        : {},
                    },
                  ],
                ]
              : [];
          }),
        ),
      },
    }).objects[objectMetadataId];

  if (!isDefined(narrowedObjectRecordsPermissions)) {
    return { metadataMaps: narrowedMetadataMaps, computedRecordPermissions };
  }

  return {
    metadataMaps: narrowedMetadataMaps,
    computedRecordPermissions: {
      ...computedRecordPermissions,
      objects: {
        ...computedRecordPermissions.objects,
        [objectMetadataId]: narrowedObjectRecordsPermissions,
      },
    },
  };
};
