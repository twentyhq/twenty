import { type ObjectRecordsPermissionQuestion } from 'src/engine/core-modules/application/application-grant-role/types/object-records-permission-question.type';
import { getDeclaredObjectRecordsPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-declared-object-records-permission.util';

export const getEffectiveObjectRecordsPermission = (
  question: ObjectRecordsPermissionQuestion,
): boolean =>
  getDeclaredObjectRecordsPermission(question) ??
  question.permissions.recordsPermissions[question.action] ??
  false;
