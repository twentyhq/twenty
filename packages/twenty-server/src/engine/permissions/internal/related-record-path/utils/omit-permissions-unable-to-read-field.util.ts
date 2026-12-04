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

const narrowedRolesPermissionsBySnapshot = new WeakMap<
  Record<string, RoleRecordsPermissions>,
  Map<string, Record<string, RoleRecordsPermissions>>
>();

const narrowRolesPermissions = ({
  rolesPermissions,
  objectMetadataId,
  fieldMetadataId,
}: {
  rolesPermissions: Record<string, RoleRecordsPermissions>;
  objectMetadataId: string;
  fieldMetadataId: string;
}): Record<string, RoleRecordsPermissions> =>
  Object.fromEntries(
    Object.entries(rolesPermissions).map(([roleId, roleRecordsPermissions]) => [
      roleId,
      omitObjectRecordsIfFieldUnreadable({
        roleRecordsPermissions,
        objectMetadataId,
        fieldMetadataId,
      }),
    ]),
  );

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
}): TMetadataMaps => {
  const { rolesPermissions } = metadataMaps;
  const fieldKey = `${objectMetadataId}:${fieldMetadataId}`;
  const cachedNarrowedByField =
    narrowedRolesPermissionsBySnapshot.get(rolesPermissions);
  const cachedNarrowedRolesPermissions = cachedNarrowedByField?.get(fieldKey);

  if (isDefined(cachedNarrowedRolesPermissions)) {
    return {
      ...metadataMaps,
      rolesPermissions: cachedNarrowedRolesPermissions,
    };
  }

  const narrowedRolesPermissions = narrowRolesPermissions({
    rolesPermissions,
    objectMetadataId,
    fieldMetadataId,
  });
  const narrowedByField =
    cachedNarrowedByField ??
    new Map<string, Record<string, RoleRecordsPermissions>>();

  narrowedByField.set(fieldKey, narrowedRolesPermissions);
  narrowedRolesPermissionsBySnapshot.set(rolesPermissions, narrowedByField);

  return { ...metadataMaps, rolesPermissions: narrowedRolesPermissions };
};
