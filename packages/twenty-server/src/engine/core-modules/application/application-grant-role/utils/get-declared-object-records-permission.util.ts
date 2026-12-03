import { type ObjectRecordsPermissionQuestion } from 'src/engine/core-modules/application/application-grant-role/types/object-records-permission-question.type';
import { getObjectsRecordsPermissions } from 'src/engine/core-modules/application/application-grant-role/utils/get-objects-records-permissions.util';

export const getDeclaredObjectRecordsPermission = ({
  permissions,
  objectUniversalIdentifier,
  action,
}: ObjectRecordsPermissionQuestion): boolean | null =>
  getObjectsRecordsPermissions(permissions).find(
    (object) => object.objectUniversalIdentifier === objectUniversalIdentifier,
  )?.[action] ?? null;
