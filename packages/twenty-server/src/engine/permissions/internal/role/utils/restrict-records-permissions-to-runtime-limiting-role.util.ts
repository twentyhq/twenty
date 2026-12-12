import { type RuntimeLimitingRole } from 'src/engine/permissions/principal/types/runtime-limiting-role.type';
import { computePermissionIntersection } from 'src/engine/permissions/internal/role/utils/compute-permission-intersection.util';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

export const restrictRecordsPermissionsToRuntimeLimitingRole = ({
  recordsPermissions,
  runtimeLimitingRole,
}: {
  recordsPermissions: RoleRecordsPermissions;
  runtimeLimitingRole: Pick<RuntimeLimitingRole, 'recordsPermissions'>;
}): RoleRecordsPermissions => {
  const intersectedRecordsPermissions = computePermissionIntersection([
    recordsPermissions,
    runtimeLimitingRole.recordsPermissions,
  ]);

  return {
    ...intersectedRecordsPermissions,
    objects: Object.fromEntries(
      Object.keys(recordsPermissions.objects).map((objectMetadataId) => [
        objectMetadataId,
        intersectedRecordsPermissions.objects[objectMetadataId],
      ]),
    ),
    rowLevelPredicateFieldsNotWritableOnCreate: Object.fromEntries(
      Object.keys(recordsPermissions.objects).map((objectMetadataId) => [
        objectMetadataId,
        runtimeLimitingRole.recordsPermissions.objects[objectMetadataId]
          ?.uneditableFields ?? [],
      ]),
    ),
  };
};
