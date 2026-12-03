import { type ObjectRecordsPermissionsManifest } from 'twenty-shared/application';

import {
  type RecordsPermissionAction,
  type RolePermissionsManifest,
} from 'src/engine/core-modules/application/application-grant-role/types/role-permissions-manifest.type';

type ObjectRecordsPermissionQuestion = {
  permissions: RolePermissionsManifest;
  objectUniversalIdentifier: string;
  action: RecordsPermissionAction;
};

export const getObjectsRecordsPermissions = (
  permissions: RolePermissionsManifest,
): ObjectRecordsPermissionsManifest[] =>
  permissions.recordsPermissions.objects ?? [];

export const getDeclaredObjectRecordsPermission = ({
  permissions,
  objectUniversalIdentifier,
  action,
}: ObjectRecordsPermissionQuestion): boolean | null =>
  getObjectsRecordsPermissions(permissions).find(
    (object) => object.objectUniversalIdentifier === objectUniversalIdentifier,
  )?.[action] ?? null;

export const getEffectiveObjectRecordsPermission = (
  question: ObjectRecordsPermissionQuestion,
): boolean =>
  getDeclaredObjectRecordsPermission(question) ??
  question.permissions.recordsPermissions[question.action] ??
  false;
