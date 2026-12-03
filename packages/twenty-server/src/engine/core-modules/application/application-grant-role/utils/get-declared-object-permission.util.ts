import { type ObjectPermissionQuestion } from 'src/engine/core-modules/application/application-grant-role/types/object-permission-question.type';

export const getDeclaredObjectPermission = ({
  permissions,
  objectUniversalIdentifier,
  action,
}: ObjectPermissionQuestion): boolean | null =>
  permissions.objectPermissions.find(
    (objectPermission) =>
      objectPermission.objectMetadataUniversalIdentifier ===
      objectUniversalIdentifier,
  )?.[action] ?? null;
