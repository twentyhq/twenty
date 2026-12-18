/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type PermissionsMetadataMaps } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { isFieldUnreadableByRole } from 'src/engine/permissions/internal/related-record-path/utils/is-field-unreadable-by-role.util';
import { isFieldUnreadableByRule } from 'src/engine/permissions/internal/related-record-path/utils/is-field-unreadable-by-rule.util';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

const omitObjectRecordsIfFieldUnreadable = ({
  roleRecordsPermissions,
  objectMetadataId,
  fieldMetadataId,
}: {
  roleRecordsPermissions: RoleRecordsPermissions;
  objectMetadataId: string;
  fieldMetadataId: string;
}): RoleRecordsPermissions => {
  const objectRecordsPermissions =
    roleRecordsPermissions.objects[objectMetadataId];

  if (!isDefined(objectRecordsPermissions)) {
    return roleRecordsPermissions;
  }

  if (
    !isFieldUnreadableByRole({
      roleRecordsPermissions,
      objectMetadataId,
      fieldMetadataId,
    })
  ) {
    return {
      ...roleRecordsPermissions,
      objects: {
        ...roleRecordsPermissions.objects,
        [objectMetadataId]: {
          ...objectRecordsPermissions,
          rowLevelRecordsPermissions: (
            objectRecordsPermissions.rowLevelRecordsPermissions ?? []
          ).filter(
            (rowLevelRecordsPermissions) =>
              !isFieldUnreadableByRule({
                rowLevelRecordsPermissions,
                fieldMetadataId,
              }),
          ),
        },
      },
    };
  }

  return {
    ...roleRecordsPermissions,
    objects: {
      ...roleRecordsPermissions.objects,
      [objectMetadataId]: {
        ...objectRecordsPermissions,
        canReadAllRecords: false,
        canUpdateAllRecords: false,
        canSoftDeleteAllRecords: false,
        canDestroyAllRecords: false,
        rowLevelRecordsPermissions: [],
      },
    },
  };
};

const rolesPermissionsByReadFieldCache = new WeakMap<
  Record<string, RoleRecordsPermissions>,
  Map<string, Record<string, RoleRecordsPermissions>>
>();

const omitRolesPermissionsUnableToReadField = ({
  rolesPermissions,
  objectMetadataId,
  fieldMetadataId,
}: {
  rolesPermissions: Record<string, RoleRecordsPermissions>;
  objectMetadataId: string;
  fieldMetadataId: string;
}): Record<string, RoleRecordsPermissions> => {
  const rolesPermissionsByReadField =
    rolesPermissionsByReadFieldCache.get(rolesPermissions) ??
    new Map<string, Record<string, RoleRecordsPermissions>>();
  const readFieldKey = `${objectMetadataId}:${fieldMetadataId}`;
  const cachedRolesPermissions = rolesPermissionsByReadField.get(readFieldKey);

  if (isDefined(cachedRolesPermissions)) {
    return cachedRolesPermissions;
  }

  const narrowedRolesPermissions: Record<string, RoleRecordsPermissions> = {};

  for (const roleId in rolesPermissions) {
    narrowedRolesPermissions[roleId] = omitObjectRecordsIfFieldUnreadable({
      roleRecordsPermissions: rolesPermissions[roleId],
      objectMetadataId,
      fieldMetadataId,
    });
  }

  rolesPermissionsByReadField.set(readFieldKey, narrowedRolesPermissions);
  rolesPermissionsByReadFieldCache.set(
    rolesPermissions,
    rolesPermissionsByReadField,
  );

  return narrowedRolesPermissions;
};

// Narrowed once per roles permissions snapshot: every read query asks for each path
export const omitPermissionsUnableToReadField = <
  TMetadataMaps extends Pick<PermissionsMetadataMaps, 'rolesPermissions'>,
>({
  metadataMaps,
  objectMetadataId,
  fieldMetadataId,
}: {
  metadataMaps: TMetadataMaps;
  objectMetadataId: string;
  fieldMetadataId: string;
}): TMetadataMaps => ({
  ...metadataMaps,
  rolesPermissions: omitRolesPermissionsUnableToReadField({
    rolesPermissions: metadataMaps.rolesPermissions,
    objectMetadataId,
    fieldMetadataId,
  }),
});
