import {
  type ObjectRecordsPermissions,
  type RowLevelRecordsPermissions,
} from 'twenty-shared/types';
import { buildRecordsPermissions } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { NO_ROLE_RECORDS_PERMISSIONS } from 'src/engine/permissions/internal/constants/no-role-records-permissions.constant';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

type ObjectRecordsPermissionsPerRole = (ObjectRecordsPermissions | undefined)[];

const unionFields = ({
  objectRecordsPermissionsPerRole,
  inaccessibleFieldsKey,
}: {
  objectRecordsPermissionsPerRole: ObjectRecordsPermissionsPerRole;
  inaccessibleFieldsKey: 'unreadableFields' | 'uneditableFields';
}): string[] => [
  ...new Set(
    objectRecordsPermissionsPerRole.flatMap(
      (objectRecordsPermissions) =>
        objectRecordsPermissions?.[inaccessibleFieldsKey] ?? [],
    ),
  ),
];

export const mergeRecordsPermissionsPerRole = ({
  recordsPermissionsPerRole,
  isGrantedAcrossRoles,
  mergeRowLevelRecordsPermissions,
}: {
  recordsPermissionsPerRole: RoleRecordsPermissions[];
  isGrantedAcrossRoles: (isGrantedByRoles: boolean[]) => boolean;
  mergeRowLevelRecordsPermissions: (
    objectRecordsPermissionsPerRole: ObjectRecordsPermissionsPerRole,
  ) => RowLevelRecordsPermissions[] | undefined;
}): RoleRecordsPermissions => {
  if (recordsPermissionsPerRole.length === 0) {
    return NO_ROLE_RECORDS_PERMISSIONS;
  }

  if (recordsPermissionsPerRole.length === 1) {
    return recordsPermissionsPerRole[0];
  }

  const objectMetadataIds = new Set(
    recordsPermissionsPerRole.flatMap(({ objects }) => Object.keys(objects)),
  );
  const objects: RoleRecordsPermissions['objects'] = {};

  for (const objectMetadataId of objectMetadataIds) {
    const objectRecordsPermissionsPerRole = recordsPermissionsPerRole.map(
      (recordsPermissions) => recordsPermissions.objects[objectMetadataId],
    );
    const rowLevelRecordsPermissions = mergeRowLevelRecordsPermissions(
      objectRecordsPermissionsPerRole,
    );

    objects[objectMetadataId] = {
      ...buildRecordsPermissions((action) =>
        isGrantedAcrossRoles(
          objectRecordsPermissionsPerRole.map(
            (objectRecordsPermissions) =>
              objectRecordsPermissions?.[action] ?? false,
          ),
        ),
      ),
      unreadableFields: unionFields({
        objectRecordsPermissionsPerRole,
        inaccessibleFieldsKey: 'unreadableFields',
      }),
      uneditableFields: unionFields({
        objectRecordsPermissionsPerRole,
        inaccessibleFieldsKey: 'uneditableFields',
      }),
      ...(isDefined(rowLevelRecordsPermissions) && {
        rowLevelRecordsPermissions,
      }),
    };
  }

  const isGranted = (
    action: Exclude<keyof RoleRecordsPermissions, 'objects'>,
  ) =>
    isGrantedAcrossRoles(
      recordsPermissionsPerRole.map(
        (recordsPermissions) => recordsPermissions[action],
      ),
    );

  return {
    canReadAllRecords: isGranted('canReadAllRecords'),
    canUpdateAllRecords: isGranted('canUpdateAllRecords'),
    canSoftDeleteAllRecords: isGranted('canSoftDeleteAllRecords'),
    canDestroyAllRecords: isGranted('canDestroyAllRecords'),
    objects,
  };
};
