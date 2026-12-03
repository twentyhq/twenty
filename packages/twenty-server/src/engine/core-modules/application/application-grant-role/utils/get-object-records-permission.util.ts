import {
  type ApplicationGrantRolePermissions,
  type RecordsPermissionAction,
} from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions.type';

type ObjectRecordsPermissionQuestion = {
  permissions: ApplicationGrantRolePermissions;
  objectUniversalIdentifier: string;
  action: RecordsPermissionAction;
};

export const getDeclaredObjectRecordsPermission = ({
  permissions,
  objectUniversalIdentifier,
  action,
}: ObjectRecordsPermissionQuestion): boolean | null =>
  permissions.recordsPermissions.objects.find(
    (object) => object.objectUniversalIdentifier === objectUniversalIdentifier,
  )?.[action] ?? null;

export const getEffectiveObjectRecordsPermission = (
  question: ObjectRecordsPermissionQuestion,
): boolean =>
  getDeclaredObjectRecordsPermission(question) ??
  question.permissions.recordsPermissions[question.action];
