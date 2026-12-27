import { type ObjectRecordsPermissions } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { NO_ROLE_RECORDS_PERMISSIONS } from 'src/engine/permissions/internal/constants/no-role-records-permissions.constant';
import { intersectRowLevelRecordsPermissions } from 'src/engine/permissions/internal/role/utils/intersect-row-level-records-permissions.util';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

const unionFields = ({
  objectRecordsPermissionsPerRole,
  inaccessibleFieldsKey,
}: {
  objectRecordsPermissionsPerRole: (ObjectRecordsPermissions | undefined)[];
  inaccessibleFieldsKey: 'unreadableFields' | 'uneditableFields';
}): string[] => [
  ...new Set(
    objectRecordsPermissionsPerRole.flatMap(
      (objectRecordsPermissions) =>
        objectRecordsPermissions?.[inaccessibleFieldsKey] ?? [],
    ),
  ),
];

const intersectObjectRecordsPermissions = (
  objectRecordsPermissionsPerRole: (ObjectRecordsPermissions | undefined)[],
): ObjectRecordsPermissions => {
  const isGrantedToAllRecordsByEveryRole = (
    isGranted: (objectRecordsPermissions: ObjectRecordsPermissions) => boolean,
  ) =>
    objectRecordsPermissionsPerRole.every(
      (objectRecordsPermissions) =>
        isDefined(objectRecordsPermissions) &&
        isGranted(objectRecordsPermissions),
    );
  const intersectedObjectRecordsPermissions: ObjectRecordsPermissions = {
    canCreateAllRecords: isGrantedToAllRecordsByEveryRole(
      ({ canCreateAllRecords }) => canCreateAllRecords,
    ),
    canReadAllRecords: isGrantedToAllRecordsByEveryRole(
      ({ canReadAllRecords }) => canReadAllRecords,
    ),
    canUpdateAllRecords: isGrantedToAllRecordsByEveryRole(
      ({ canUpdateAllRecords }) => canUpdateAllRecords,
    ),
    canSoftDeleteAllRecords: isGrantedToAllRecordsByEveryRole(
      ({ canSoftDeleteAllRecords }) => canSoftDeleteAllRecords,
    ),
    canDestroyAllRecords: isGrantedToAllRecordsByEveryRole(
      ({ canDestroyAllRecords }) => canDestroyAllRecords,
    ),
    unreadableFields: unionFields({
      objectRecordsPermissionsPerRole,
      inaccessibleFieldsKey: 'unreadableFields',
    }),
    uneditableFields: unionFields({
      objectRecordsPermissionsPerRole,
      inaccessibleFieldsKey: 'uneditableFields',
    }),
  };

  // An empty list still marks the object as restricted by rules
  return objectRecordsPermissionsPerRole.some((objectRecordsPermissions) =>
    isDefined(objectRecordsPermissions?.rowLevelRecordsPermissions),
  )
    ? {
        ...intersectedObjectRecordsPermissions,
        rowLevelRecordsPermissions: intersectRowLevelRecordsPermissions(
          objectRecordsPermissionsPerRole,
        ),
      }
    : intersectedObjectRecordsPermissions;
};

export const computePermissionIntersection = (
  recordsPermissionsPerRole: RoleRecordsPermissions[],
): RoleRecordsPermissions => {
  if (recordsPermissionsPerRole.length === 0) {
    return NO_ROLE_RECORDS_PERMISSIONS;
  }

  if (recordsPermissionsPerRole.length === 1) {
    return recordsPermissionsPerRole[0];
  }

  const objectMetadataIds = new Set(
    recordsPermissionsPerRole.flatMap((recordsPermissions) =>
      Object.keys(recordsPermissions.objects),
    ),
  );
  const objects: RoleRecordsPermissions['objects'] = {};

  for (const objectMetadataId of objectMetadataIds) {
    objects[objectMetadataId] = intersectObjectRecordsPermissions(
      recordsPermissionsPerRole.map(
        (recordsPermissions) => recordsPermissions.objects[objectMetadataId],
      ),
    );
  }

  return {
    canReadAllRecords: recordsPermissionsPerRole.every(
      ({ canReadAllRecords }) => canReadAllRecords,
    ),
    canUpdateAllRecords: recordsPermissionsPerRole.every(
      ({ canUpdateAllRecords }) => canUpdateAllRecords,
    ),
    canSoftDeleteAllRecords: recordsPermissionsPerRole.every(
      ({ canSoftDeleteAllRecords }) => canSoftDeleteAllRecords,
    ),
    canDestroyAllRecords: recordsPermissionsPerRole.every(
      ({ canDestroyAllRecords }) => canDestroyAllRecords,
    ),
    objects,
  };
};
